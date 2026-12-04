use axum::http::{header, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::Json;
use serde::Serialize;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErrorCode {
    SessionExpired,
    SessionNotFound,
    PuzzleLocked,
    PuzzleAlreadySolved,
    MissionIncomplete,
    HintSequence,
    HintUnavailable,
    ValidationError,
    RateLimited,
    NotFound,
    Internal,
}

impl ErrorCode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::SessionExpired => "SESSION_EXPIRED",
            Self::SessionNotFound => "SESSION_NOT_FOUND",
            Self::PuzzleLocked => "PUZZLE_LOCKED",
            Self::PuzzleAlreadySolved => "PUZZLE_ALREADY_SOLVED",
            Self::MissionIncomplete => "MISSION_INCOMPLETE",
            Self::HintSequence => "HINT_SEQUENCE",
            Self::HintUnavailable => "HINT_UNAVAILABLE",
            Self::ValidationError => "VALIDATION_ERROR",
            Self::RateLimited => "RATE_LIMITED",
            Self::NotFound => "NOT_FOUND",
            Self::Internal => "INTERNAL",
        }
    }
}

#[derive(Debug)]
pub struct ApiError {
    pub status: StatusCode,
    pub code: ErrorCode,
    pub message: &'static str,
    pub retry_after_seconds: Option<u64>,
}

#[derive(Serialize)]
struct ErrorBody {
    code: &'static str,
    message: &'static str,
    request_id: String,
}

#[derive(Serialize)]
struct ErrorEnvelope {
    error: ErrorBody,
}

impl ApiError {
    pub fn new(status: StatusCode, code: ErrorCode, message: &'static str) -> Self {
        Self {
            status,
            code,
            message,
            retry_after_seconds: None,
        }
    }

    pub fn unauthorized() -> Self {
        Self::new(
            StatusCode::UNAUTHORIZED,
            ErrorCode::SessionNotFound,
            "missing or invalid session",
        )
    }

    pub fn expired() -> Self {
        Self::new(
            StatusCode::UNAUTHORIZED,
            ErrorCode::SessionExpired,
            "session expired",
        )
    }

    pub fn validation(message: &'static str) -> Self {
        Self::new(
            StatusCode::UNPROCESSABLE_ENTITY,
            ErrorCode::ValidationError,
            message,
        )
    }

    pub fn locked() -> Self {
        Self::new(
            StatusCode::FORBIDDEN,
            ErrorCode::PuzzleLocked,
            "puzzle is locked",
        )
    }

    pub fn unavailable() -> Self {
        Self::new(
            StatusCode::SERVICE_UNAVAILABLE,
            ErrorCode::Internal,
            "command service unavailable",
        )
    }

    pub fn not_found(message: &'static str) -> Self {
        Self::new(StatusCode::NOT_FOUND, ErrorCode::NotFound, message)
    }

    pub fn rate_limited(retry_after_seconds: u64) -> Self {
        let mut error = Self::new(
            StatusCode::TOO_MANY_REQUESTS,
            ErrorCode::RateLimited,
            "too many requests; wait before retrying",
        );
        error.retry_after_seconds = Some(retry_after_seconds.max(1));
        error
    }

    pub fn hint_sequence() -> Self {
        Self::new(
            StatusCode::CONFLICT,
            ErrorCode::HintSequence,
            "hints must be revealed in order",
        )
    }

    pub fn hint_unavailable() -> Self {
        Self::new(
            StatusCode::NOT_FOUND,
            ErrorCode::HintUnavailable,
            "hint unavailable",
        )
    }

    pub fn already_solved() -> Self {
        Self::new(
            StatusCode::CONFLICT,
            ErrorCode::PuzzleAlreadySolved,
            "puzzle already solved",
        )
    }

    pub fn mission_incomplete() -> Self {
        Self::new(
            StatusCode::CONFLICT,
            ErrorCode::MissionIncomplete,
            "mission is not complete",
        )
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let request_id = Uuid::new_v4().to_string();
        let body = Json(ErrorEnvelope {
            error: ErrorBody {
                code: self.code.as_str(),
                message: self.message,
                request_id: request_id.clone(),
            },
        });
        let mut response = (self.status, body).into_response();
        if let Ok(value) = HeaderValue::from_str(&request_id) {
            response.headers_mut().insert("x-request-id", value);
        }
        response
            .headers_mut()
            .insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
        if let Some(seconds) = self.retry_after_seconds {
            if let Ok(value) = HeaderValue::from_str(&seconds.to_string()) {
                response.headers_mut().insert(header::RETRY_AFTER, value);
            }
        }
        response
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn error_body_is_a_stable_envelope() {
        let response = ApiError::locked().into_response();
        assert_eq!(response.status(), StatusCode::FORBIDDEN);
        assert!(response.headers().contains_key("x-request-id"));
        assert!(response.headers().contains_key(header::CACHE_CONTROL));
    }
}
