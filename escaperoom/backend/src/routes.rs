use crate::config::Config;
use crate::error::ApiError;
use crate::health::{health_handler, AppState};
use crate::persistence::{
    DebriefRecord, MissionRecord, PuzzleProgressRepository, PuzzleRecord, StoreError,
};
use crate::session::Session;
use axum::extract::rejection::JsonRejection;
use axum::extract::{Path, State};
use axum::http::{header, HeaderMap, HeaderValue, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

const MAX_TEXT_INPUT_CHARS: usize = 200;

fn cookie_value(headers: &HeaderMap, name: &str) -> Option<String> {
    headers
        .get(header::COOKIE)
        .and_then(|v| v.to_str().ok())
        .and_then(|cookies| {
            cookies.split(';').find_map(|part| {
                let (key, value) = part.trim().split_once('=')?;
                (key == name).then(|| value.to_string())
            })
        })
}

fn origin_allowed(headers: &HeaderMap, config: &Config) -> bool {
    if config.allowed_origins.is_empty() {
        return true;
    }
    headers
        .get(header::ORIGIN)
        .and_then(|v| v.to_str().ok())
        .is_some_and(|origin| {
            config
                .allowed_origins
                .iter()
                .any(|allowed| allowed == origin)
        })
}

fn require_origin(headers: &HeaderMap, config: &Config) -> Result<(), ApiError> {
    if origin_allowed(headers, config) {
        Ok(())
    } else {
        Err(ApiError::new(
            StatusCode::FORBIDDEN,
            crate::error::ErrorCode::ValidationError,
            "origin not allowed",
        ))
    }
}

fn set_session_cookie(token: &str, config: &Config) -> HeaderValue {
    let secure = if config.cookie_secure { "Secure; " } else { "" };
    let value = format!(
        "ce_session={token}; Path=/api/cyber; HttpOnly; {secure}SameSite=Lax; Max-Age=7200"
    );
    HeaderValue::from_str(&value).expect("session cookie is header-safe")
}

fn no_store_headers() -> HeaderMap {
    let mut headers = HeaderMap::new();
    headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
    headers
}

fn json_body<T>(payload: Result<Json<T>, JsonRejection>) -> Result<T, ApiError> {
    payload.map(|Json(value)| value).map_err(|rejection| {
        if rejection.status() == StatusCode::PAYLOAD_TOO_LARGE {
            ApiError::new(
                StatusCode::PAYLOAD_TOO_LARGE,
                crate::error::ErrorCode::ValidationError,
                "request body too large",
            )
        } else {
            ApiError::validation("malformed JSON request body")
        }
    })
}

fn validated_text(value: &str, field: &'static str, max_chars: usize) -> Result<String, ApiError> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err(ApiError::validation(field));
    }
    if trimmed.chars().count() > max_chars {
        return Err(ApiError::validation(field));
    }
    if trimmed
        .chars()
        .any(|character| character.is_control() && character != '\n' && character != '\t')
    {
        return Err(ApiError::validation(field));
    }
    Ok(trimmed.to_string())
}

fn status_name(status: crate::session::SessionStatus) -> &'static str {
    match status {
        crate::session::SessionStatus::Active => "active",
        crate::session::SessionStatus::Completed => "completed",
        crate::session::SessionStatus::Abandoned => "abandoned",
        crate::session::SessionStatus::Expired => "expired",
    }
}

fn store_unavailable() -> ApiError {
    ApiError::unavailable()
}

fn puzzle_repo(
    state: &AppState,
) -> Result<std::sync::Arc<dyn PuzzleProgressRepository + Send + Sync>, ApiError> {
    state.puzzle_repo.clone().ok_or_else(store_unavailable)
}

async fn resolve_session(state: &AppState, headers: &HeaderMap) -> Result<Session, ApiError> {
    let session_repo = state.session_repo.clone().ok_or_else(store_unavailable)?;
    let token = cookie_value(headers, "ce_session").ok_or_else(ApiError::unauthorized)?;
    let service = crate::session::service::SessionService::new(session_repo, 7200, 43200);
    match service.resolve_session(&token).await {
        Ok(session) => Ok(session),
        Err(crate::session::service::SessionServiceError::Expired) => Err(ApiError::expired()),
        Err(crate::session::service::SessionServiceError::Store(_)) => Err(store_unavailable()),
        Err(crate::session::service::SessionServiceError::InvalidToken) => {
            Err(ApiError::unauthorized())
        }
    }
}

#[derive(Serialize)]
struct MissionDto {
    slug: String,
    title: String,
}

#[derive(Serialize)]
struct SessionProgressDto {
    slug: String,
    position: i32,
    category: String,
    state: String,
    wrong_attempts: i32,
    awarded_points: i32,
    hints_used: Vec<u32>,
    hint_penalty: i32,
}

#[derive(Serialize)]
struct SessionResponse {
    status: &'static str,
    mission: MissionDto,
    progress: Vec<SessionProgressDto>,
    started_at: DateTime<Utc>,
    completed_at: Option<DateTime<Utc>>,
}

async fn session_payload(
    repo: &std::sync::Arc<dyn PuzzleProgressRepository + Send + Sync>,
    session: &Session,
    mission: MissionRecord,
) -> Result<SessionResponse, ApiError> {
    let progress = repo
        .get_session_progress(session.id)
        .await
        .map_err(|_| store_unavailable())?;
    let progress = progress
        .into_iter()
        .map(|entry| {
            let mask = entry.revealed_hint_mask.max(0) as u32;
            SessionProgressDto {
                slug: entry.slug,
                position: entry.position,
                category: entry.category,
                state: entry.state,
                wrong_attempts: entry.wrong_attempts,
                awarded_points: entry.awarded_points,
                hints_used: crate::domain::hints_used(mask),
                hint_penalty: crate::domain::hint_penalty(mask),
            }
        })
        .collect();
    Ok(SessionResponse {
        status: status_name(session.status),
        mission: MissionDto {
            slug: mission.slug,
            title: mission.title,
        },
        progress,
        started_at: session.started_at,
        completed_at: session.completed_at,
    })
}

async fn boot_payload(
    repo: &std::sync::Arc<dyn PuzzleProgressRepository + Send + Sync>,
    session: &Session,
) -> Result<SessionResponse, ApiError> {
    let mission = repo
        .get_mission(session.mission_id)
        .await
        .map_err(|_| store_unavailable())?
        .ok_or_else(store_unavailable)?;
    repo.initialize_session_progress(mission.id, session.id)
        .await
        .map_err(|_| store_unavailable())?;
    session_payload(repo, session, mission).await
}

pub async fn create_session(State(state): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let result = create_or_resume(&state, &headers).await;
    match result {
        Ok(response) => response,
        Err(error) => error.into_response(),
    }
}

async fn create_or_resume(state: &AppState, headers: &HeaderMap) -> Result<Response, ApiError> {
    let session_repo = state.session_repo.clone().ok_or_else(store_unavailable)?;
    let repo = puzzle_repo(state)?;

    if let Some(token) = cookie_value(headers, "ce_session") {
        let service =
            crate::session::service::SessionService::new(session_repo.clone(), 7200, 43200);
        if let Ok(session) = service.resolve_session(&token).await {
            let payload = boot_payload(&repo, &session).await?;
            let mut response_headers = no_store_headers();
            response_headers.insert(header::CACHE_CONTROL, HeaderValue::from_static("no-store"));
            return Ok((StatusCode::OK, response_headers, Json(payload)).into_response());
        }
    }

    let mission = repo
        .default_mission()
        .await
        .map_err(|_| store_unavailable())?
        .ok_or_else(store_unavailable)?;
    let service = crate::session::service::SessionService::new(session_repo, 7200, 43200);
    let (token, session) = service
        .create_session(mission.id)
        .await
        .map_err(|_| store_unavailable())?;
    if repo
        .initialize_session_progress(mission.id, session.id)
        .await
        .is_err()
    {
        let _ = service.revoke_session(&token).await;
        return Err(store_unavailable());
    }
    let payload = session_payload(&repo, &session, mission).await?;
    let mut response_headers = no_store_headers();
    response_headers.insert(
        header::SET_COOKIE,
        set_session_cookie(&token, &state.config),
    );
    Ok((StatusCode::CREATED, response_headers, Json(payload)).into_response())
}

pub async fn get_session(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let result = async {
        let session = resolve_session(&state, &headers).await?;
        let repo = puzzle_repo(&state)?;
        let payload = boot_payload(&repo, &session).await?;
        Ok::<_, ApiError>((StatusCode::OK, no_store_headers(), Json(payload)).into_response())
    }
    .await;
    match result {
        Ok(response) => response,
        Err(error) => error.into_response(),
    }
}

pub async fn restart_session(State(state): State<AppState>, headers: HeaderMap) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let result = restart_inner(&state, &headers).await;
    match result {
        Ok(response) => response,
        Err(error) => error.into_response(),
    }
}

async fn restart_inner(state: &AppState, headers: &HeaderMap) -> Result<Response, ApiError> {
    let session_repo = state.session_repo.clone().ok_or_else(store_unavailable)?;
    let repo = puzzle_repo(state)?;
    let service = crate::session::service::SessionService::new(session_repo.clone(), 7200, 43200);

    if let Some(token) = cookie_value(headers, "ce_session") {
        let _ = service.revoke_session(&token).await;
    }

    let mission = repo
        .default_mission()
        .await
        .map_err(|_| store_unavailable())?
        .ok_or_else(store_unavailable)?;
    let (token, session) = service
        .create_session(mission.id)
        .await
        .map_err(|_| store_unavailable())?;
    if repo
        .initialize_session_progress(mission.id, session.id)
        .await
        .is_err()
    {
        let _ = service.revoke_session(&token).await;
        return Err(store_unavailable());
    }
    let payload = session_payload(&repo, &session, mission).await?;
    let mut response_headers = no_store_headers();
    response_headers.insert(
        header::SET_COOKIE,
        set_session_cookie(&token, &state.config),
    );
    Ok((StatusCode::CREATED, response_headers, Json(payload)).into_response())
}

#[derive(Serialize)]
struct HintMetaDto {
    tier: i32,
    cost: i32,
    revealed: bool,
}

#[derive(Serialize)]
struct PuzzleResponse {
    slug: String,
    state: String,
    solved: bool,
    wrong_attempts: i32,
    evidence: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    source_lines: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    transcript: Option<String>,
    hints: Vec<HintMetaDto>,
}

fn evidence_for(slug: &str) -> Option<(String, Option<Vec<String>>, Option<String>)> {
    match slug {
        "breach-trail" => Some((crate::puzzle::BREACH_TRAIL_LOG.to_string(), None, None)),
        "intercepted-note" => Some((
            format!(
                "{}\n\n{}",
                crate::puzzle::INTERCEPTED_NOTE_EVIDENCE,
                crate::puzzle::INTERCEPTED_NOTE_SUPPLEMENT
            ),
            None,
            None,
        )),
        "stop-the-countdown" => Some((
            crate::puzzle::STOP_THE_COUNTDOWN_EVIDENCE.to_string(),
            None,
            None,
        )),
        _ => None,
    }
}

async fn load_puzzle(
    state: &AppState,
    headers: &HeaderMap,
    slug: &str,
) -> Result<
    (
        Session,
        std::sync::Arc<dyn PuzzleProgressRepository + Send + Sync>,
        PuzzleRecord,
        crate::persistence::ProgressRecord,
    ),
    ApiError,
> {
    let session = resolve_session(state, headers).await?;
    let repo = puzzle_repo(state)?;
    let puzzle = repo
        .get_puzzle_by_slug(slug)
        .await
        .map_err(|_| store_unavailable())?
        .ok_or_else(|| ApiError::not_found("puzzle not found"))?;
    let progress = repo
        .get_progress(session.id, puzzle.id)
        .await
        .map_err(|_| store_unavailable())?
        .ok_or_else(|| ApiError::not_found("puzzle progress not found"))?;
    if progress.state == "locked" {
        return Err(ApiError::locked());
    }
    Ok((session, repo, puzzle, progress))
}

pub async fn get_puzzle(
    State(state): State<AppState>,
    Path(slug): Path<String>,
    headers: HeaderMap,
) -> Response {
    let result = async {
        let (_, _, puzzle, progress) = load_puzzle(&state, &headers, &slug).await?;
        let (evidence, source_lines, transcript) =
            evidence_for(&puzzle.slug).ok_or_else(|| ApiError::not_found("puzzle not found"))?;
        let mask = progress.revealed_hint_mask.max(0) as u32;
        let hints = (1..=3)
            .map(|tier| HintMetaDto {
                tier,
                cost: crate::domain::hint_cost(tier as u32),
                revealed: crate::domain::hints_used(mask).contains(&(tier as u32)),
            })
            .collect();
        let payload = PuzzleResponse {
            slug: puzzle.slug,
            state: progress.state.clone(),
            solved: progress.state == "solved",
            wrong_attempts: progress.wrong_attempts,
            evidence,
            source_lines,
            transcript,
            hints,
        };
        Ok::<_, ApiError>((StatusCode::OK, no_store_headers(), Json(payload)).into_response())
    }
    .await;
    match result {
        Ok(response) => response,
        Err(error) => error.into_response(),
    }
}

#[derive(Deserialize)]
pub struct BreachTrailSubmissionBody {
    attacker_ip: String,
    compromised_account: String,
    first_access_line: i64,
}

#[derive(Deserialize)]
pub struct InterceptedNoteSubmissionBody {
    cipher: String,
    passphrase: String,
}

#[derive(Deserialize)]
pub struct TerminalCommandBody {
    command: String,
}

#[derive(Deserialize)]
pub struct HintBody {
    tier: i32,
}

#[derive(Serialize)]
struct AttemptResponse {
    correct: bool,
    matched: u8,
    total: u8,
    #[serde(skip_serializing_if = "Option::is_none")]
    points_awarded: Option<i32>,
    state: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    next_puzzle: Option<String>,
    mission_completed: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    total_score: Option<i32>,
}

fn map_submit_error(error: StoreError) -> ApiError {
    match error {
        StoreError::Locked => ApiError::locked(),
        StoreError::NotFound => ApiError::not_found("puzzle not found"),
        _ => store_unavailable(),
    }
}

async fn record_answer(
    state: &AppState,
    headers: &HeaderMap,
    slug: &str,
    correct: bool,
    matched: u8,
    total: u8,
) -> Result<Response, ApiError> {
    let (session, repo, puzzle, _progress) = load_puzzle(state, headers, slug).await?;
    state
        .limiter
        .check_attempt(&format!("{}:{}", session.id, slug))
        .map_err(ApiError::rate_limited)?;
    let outcome = repo
        .submit_attempt(session.id, puzzle.id, correct, matched as i32)
        .await
        .map_err(map_submit_error)?;
    Ok(Json(AttemptResponse {
        correct,
        matched,
        total,
        points_awarded: outcome.points_awarded,
        state: outcome.state,
        next_puzzle: outcome.next_puzzle,
        mission_completed: outcome.mission_completed,
        total_score: outcome.total_score,
    })
    .into_response())
}

pub async fn submit_breach_trail(
    State(state): State<AppState>,
    headers: HeaderMap,
    payload: Result<Json<BreachTrailSubmissionBody>, JsonRejection>,
) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let body = match json_body(payload) {
        Ok(body) => body,
        Err(error) => return error.into_response(),
    };
    let account = match validated_text(&body.compromised_account, "compromised_account", 64) {
        Ok(value) => value,
        Err(error) => return error.into_response(),
    };
    if body.first_access_line < 1 || body.first_access_line > 10_000 {
        return ApiError::validation("first_access_line").into_response();
    }
    let expected = crate::puzzle::BreachTrailAnswer {
        attacker_ip: "185.220.101.42".to_string(),
        compromised_account: "svc-berth".to_string(),
        first_access_line: 12,
    };
    let submission = crate::puzzle::BreachTrailSubmission {
        attacker_ip: body.attacker_ip,
        compromised_account: account,
        first_access_line: body.first_access_line,
    };
    let (correct, matched) = crate::puzzle::validate_breach_trail(&submission, &expected);
    respond(record_answer(&state, &headers, "breach-trail", correct, matched, 3).await)
}

pub async fn submit_intercepted_note(
    State(state): State<AppState>,
    headers: HeaderMap,
    payload: Result<Json<InterceptedNoteSubmissionBody>, JsonRejection>,
) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let body = match json_body(payload) {
        Ok(body) => body,
        Err(error) => return error.into_response(),
    };
    let cipher = match validated_text(&body.cipher, "cipher", 64) {
        Ok(value) => value,
        Err(error) => return error.into_response(),
    };
    let passphrase = match validated_text(&body.passphrase, "passphrase", 128) {
        Ok(value) => value,
        Err(error) => return error.into_response(),
    };
    let submission = crate::puzzle::InterceptedNoteSubmission { cipher, passphrase };
    let (correct, matched) = crate::puzzle::validate_intercepted_note(
        &submission,
        &crate::puzzle::intercepted_note_answer(),
    );
    respond(record_answer(&state, &headers, "intercepted-note", correct, matched, 2).await)
}

#[derive(Serialize)]
struct CountdownDto {
    stage: i32,
    status: String,
    remaining_seconds: i64,
    elapsed_seconds: i64,
    started_at: DateTime<Utc>,
    penalties_seconds: i32,
    penalty_count: i32,
    attacker_blocked: bool,
    process_alive: bool,
    cron_removed: bool,
    restart_seconds: Option<i64>,
    hints_used: Vec<i32>,
    accepted: bool,
    output: Vec<String>,
    z3r0: Option<String>,
    lesson: Option<String>,
    clear: bool,
    solved: bool,
    destroyed: bool,
    points_awarded: Option<i32>,
    total_score: Option<i32>,
    incident_report: Vec<String>,
}

fn countdown_dto(snapshot: crate::persistence::CountdownSnapshot) -> CountdownDto {
    let hints_used = (1..=4)
        .filter(|tier| snapshot.hint_mask & (1 << (tier - 1)) != 0)
        .collect();
    CountdownDto {
        stage: snapshot.stage,
        status: snapshot.status,
        remaining_seconds: snapshot.remaining_seconds,
        elapsed_seconds: snapshot.elapsed_seconds,
        started_at: snapshot.started_at,
        penalties_seconds: snapshot.penalties_seconds,
        penalty_count: snapshot.penalty_count,
        attacker_blocked: snapshot.attacker_blocked,
        process_alive: snapshot.process_alive,
        cron_removed: snapshot.cron_removed,
        restart_seconds: snapshot.restart_seconds,
        hints_used,
        accepted: snapshot.accepted,
        output: snapshot.output,
        z3r0: snapshot.z3r0,
        lesson: snapshot.lesson,
        clear: snapshot.clear,
        solved: snapshot.solved,
        destroyed: snapshot.destroyed,
        points_awarded: snapshot.points_awarded,
        total_score: snapshot.total_score,
        incident_report: snapshot.incident_report,
    }
}

pub async fn get_countdown_terminal(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let result = async {
        let (session, repo, puzzle, _) =
            load_puzzle(&state, &headers, "stop-the-countdown").await?;
        let snapshot = repo
            .countdown_state(session.id, puzzle.id)
            .await
            .map_err(map_submit_error)?;
        Ok::<_, ApiError>(
            (
                StatusCode::OK,
                no_store_headers(),
                Json(countdown_dto(snapshot)),
            )
                .into_response(),
        )
    }
    .await;
    respond(result)
}

pub async fn submit_countdown_command(
    State(state): State<AppState>,
    headers: HeaderMap,
    payload: Result<Json<TerminalCommandBody>, JsonRejection>,
) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let body = match json_body(payload) {
        Ok(body) => body,
        Err(error) => return error.into_response(),
    };
    let command = match validated_text(&body.command, "command", 200) {
        Ok(value) => value,
        Err(error) => return error.into_response(),
    };
    let result = async {
        let (session, repo, puzzle, _) =
            load_puzzle(&state, &headers, "stop-the-countdown").await?;
        state
            .limiter
            .check_terminal(&format!("{}:stop-the-countdown", session.id))
            .map_err(ApiError::rate_limited)?;
        let snapshot = repo
            .countdown_command(session.id, puzzle.id, &command)
            .await
            .map_err(map_submit_error)?;
        Ok::<_, ApiError>(
            (
                StatusCode::OK,
                no_store_headers(),
                Json(countdown_dto(snapshot)),
            )
                .into_response(),
        )
    }
    .await;
    respond(result)
}

fn respond(result: Result<Response, ApiError>) -> Response {
    match result {
        Ok(response) => response,
        Err(error) => error.into_response(),
    }
}

#[derive(Serialize)]
struct HintResponse {
    tier: i32,
    cost: i32,
    text: String,
    charged: bool,
    hints_used: Vec<u32>,
}

pub async fn reveal_hint(
    State(state): State<AppState>,
    Path(slug): Path<String>,
    headers: HeaderMap,
    payload: Result<Json<HintBody>, JsonRejection>,
) -> Response {
    if let Err(error) = require_origin(&headers, &state.config) {
        return error.into_response();
    }
    let body = match json_body(payload) {
        Ok(body) => body,
        Err(error) => return error.into_response(),
    };
    if !(1..=3).contains(&body.tier) {
        return ApiError::validation("tier").into_response();
    }
    let result = async {
        let (session, repo, puzzle, progress) = load_puzzle(&state, &headers, &slug).await?;
        if progress.state == "solved" {
            return Err(ApiError::already_solved());
        }
        state
            .limiter
            .check_hint(&format!("{}:{}", session.id, slug))
            .map_err(ApiError::rate_limited)?;
        let outcome = repo
            .reveal_hint(session.id, puzzle.id, body.tier)
            .await
            .map_err(|error| match error {
                StoreError::Locked => ApiError::locked(),
                StoreError::Solved => ApiError::already_solved(),
                StoreError::HintSequence => ApiError::hint_sequence(),
                StoreError::HintUnavailable => ApiError::hint_unavailable(),
                StoreError::NotFound => ApiError::not_found("hint not found"),
                StoreError::Unavailable => store_unavailable(),
            })?;
        let hints_used = crate::domain::hints_used(outcome.revealed_mask.max(0) as u32);
        Ok::<_, ApiError>(
            Json(HintResponse {
                tier: outcome.tier,
                cost: outcome.cost,
                text: outcome.text,
                charged: outcome.charged,
                hints_used,
            })
            .into_response(),
        )
    }
    .await;
    respond(result)
}

#[derive(Serialize)]
struct DebriefPuzzleDto {
    slug: String,
    position: i32,
    category: String,
    state: String,
    wrong_attempts: i32,
    awarded_points: i32,
    hints_used: Vec<u32>,
    hint_penalty: i32,
    solved_at: Option<DateTime<Utc>>,
}

#[derive(Serialize)]
struct DebriefResponse {
    status: String,
    started_at: DateTime<Utc>,
    completed_at: Option<DateTime<Utc>>,
    total: i32,
    rating: String,
    time_bonus: i32,
    wrong_attempts: i32,
    hint_penalty: i32,
    completed_puzzles: usize,
    puzzles: Vec<DebriefPuzzleDto>,
}

fn debrief_response(record: DebriefRecord) -> DebriefResponse {
    let wrong_attempts = record.puzzles.iter().map(|p| p.wrong_attempts).sum();
    let hint_penalty = record.puzzles.iter().map(|p| p.hint_penalty).sum();
    let completed_puzzles = record
        .puzzles
        .iter()
        .filter(|p| p.state == "solved")
        .count();
    DebriefResponse {
        status: record.status,
        started_at: record.started_at,
        completed_at: record.completed_at,
        total: record.total,
        rating: record.rating,
        time_bonus: record.time_bonus,
        wrong_attempts,
        hint_penalty,
        completed_puzzles,
        puzzles: record
            .puzzles
            .into_iter()
            .map(|puzzle| DebriefPuzzleDto {
                slug: puzzle.slug,
                position: puzzle.position,
                category: puzzle.category,
                state: puzzle.state,
                wrong_attempts: puzzle.wrong_attempts,
                awarded_points: puzzle.awarded_points,
                hints_used: puzzle.hints_used,
                hint_penalty: puzzle.hint_penalty,
                solved_at: puzzle.solved_at,
            })
            .collect(),
    }
}

pub async fn get_debrief(State(state): State<AppState>, headers: HeaderMap) -> Response {
    let result = async {
        let session = resolve_session(&state, &headers).await?;
        let repo = puzzle_repo(&state)?;
        let record = repo
            .get_debrief(session.id)
            .await
            .map_err(|_| store_unavailable())?
            .ok_or_else(ApiError::mission_incomplete)?;
        Ok::<_, ApiError>(
            (
                StatusCode::OK,
                no_store_headers(),
                Json(debrief_response(record)),
            )
                .into_response(),
        )
    }
    .await;
    respond(result)
}

pub fn app_router(state: AppState) -> Router {
    Router::new()
        .route("/v1/health", get(health_handler))
        .route("/v1/sessions", post(create_session))
        .route("/v1/session", get(get_session))
        .route("/v1/session/restart", post(restart_session))
        .route("/v1/debrief", get(get_debrief))
        .route("/v1/puzzles/:slug", get(get_puzzle))
        .route("/v1/puzzles/:slug/hints", post(reveal_hint))
        .route(
            "/v1/puzzles/breach-trail/attempts",
            post(submit_breach_trail),
        )
        .route(
            "/v1/puzzles/intercepted-note/attempts",
            post(submit_intercepted_note),
        )
        .route(
            "/v1/puzzles/stop-the-countdown/terminal",
            get(get_countdown_terminal),
        )
        .route(
            "/v1/puzzles/stop-the-countdown/commands",
            post(submit_countdown_command),
        )
        .layer(axum::extract::DefaultBodyLimit::max(16 * 1024))
        .with_state(state)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::abuse::AbuseLimiter;
    use crate::persistence::{
        InMemoryPuzzleRepository, InMemorySessionRepository, MissionRecord, ProgressRecord,
        PuzzleRecord, SessionRepository, SubmitOutcome,
    };
    use axum::body::Body;
    use axum::http::{Method, Request};
    use std::sync::Arc;
    use tower::ServiceExt;
    use uuid::Uuid;

    fn test_config() -> Arc<Config> {
        Arc::new(Config {
            app_env: crate::config::AppEnv::Dev,
            port: 8080,
            allowed_origins: vec![],
            cookie_secure: false,
            database_url: None,
            db_connect_timeout: std::time::Duration::from_secs(2),
        })
    }

    struct TestApp {
        app: Router,
        token: String,
        sessions: Arc<InMemorySessionRepository>,
        puzzles: Arc<InMemoryPuzzleRepository>,
    }

    async fn test_app_with_limiter(limiter: AbuseLimiter) -> TestApp {
        let sessions = Arc::new(InMemorySessionRepository::new());
        let puzzles = Arc::new(InMemoryPuzzleRepository::new());
        let mission = puzzles.default_mission().await.unwrap().unwrap();
        let session_repo: Arc<dyn SessionRepository + Send + Sync> = sessions.clone();
        let service = crate::session::service::SessionService::new(session_repo, 7200, 43200);
        let (token, session) = service.create_session(mission.id).await.unwrap();
        puzzles
            .initialize_session_progress(mission.id, session.id)
            .await
            .unwrap();
        let state = AppState {
            config: test_config(),
            db: Arc::new(crate::health::NoopDbHealth),
            session_repo: Some(sessions.clone()),
            puzzle_repo: Some(puzzles.clone()),
            limiter,
        };
        TestApp {
            app: app_router(state),
            token,
            sessions,
            puzzles,
        }
    }

    async fn test_app() -> TestApp {
        test_app_with_limiter(AbuseLimiter::disabled()).await
    }

    async fn call(
        app: &Router,
        method: Method,
        uri: &str,
        token: Option<&str>,
        body: Option<String>,
    ) -> (StatusCode, HeaderMap, String) {
        let mut builder = Request::builder().method(method).uri(uri);
        if body.is_some() {
            builder = builder.header("content-type", "application/json");
        }
        if let Some(token) = token {
            builder = builder.header("cookie", format!("ce_session={token}"));
        }
        let request = builder.body(Body::from(body.unwrap_or_default())).unwrap();
        let response = app.clone().oneshot(request).await.unwrap();
        let status = response.status();
        let headers = response.headers().clone();
        let bytes = axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap();
        (status, headers, String::from_utf8_lossy(&bytes).to_string())
    }

    fn json(body: &str) -> serde_json::Value {
        serde_json::from_str(body).unwrap()
    }

    fn output_text(value: &serde_json::Value) -> String {
        value["output"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|line| line.as_str())
            .collect::<Vec<_>>()
            .join("\n")
    }

    const BREACH_CORRECT: &str = r#"{"attacker_ip":"185.220.101.42","compromised_account":"svc-berth","first_access_line":12}"#;
    const NOTE_CORRECT: &str = r#"{"cipher":"Vigenere","passphrase":"low-tide"}"#;
    const GATE_CORRECT: &str = r#"{"vulnerable_lines":[24],"vulnerability":"SQL injection","remediation":"Use parameterized queries with bind variables."}"#;

    async fn solve(app: &Router, token: &str, slug: &str, body: &str) {
        let (status, _, response) = call(
            app,
            Method::POST,
            &format!("/v1/puzzles/{slug}/attempts"),
            Some(token),
            Some(body.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{response}");
        assert_eq!(json(&response)["correct"], true, "{response}");
    }

    #[tokio::test]
    async fn session_creation_initializes_progress_and_cookie() {
        let sessions = Arc::new(InMemorySessionRepository::new());
        let puzzles = Arc::new(InMemoryPuzzleRepository::new());
        let state = AppState {
            config: test_config(),
            db: Arc::new(crate::health::NoopDbHealth),
            session_repo: Some(sessions),
            puzzle_repo: Some(puzzles),
            limiter: AbuseLimiter::disabled(),
        };
        let app = app_router(state);
        let (status, headers, body) = call(&app, Method::POST, "/v1/sessions", None, None).await;
        assert_eq!(status, StatusCode::CREATED, "{body}");
        let cookie = headers.get(header::SET_COOKIE).unwrap().to_str().unwrap();
        assert!(cookie.contains("HttpOnly"));
        assert!(cookie.contains("Path=/api/cyber"));
        let parsed = json(&body);
        assert_eq!(parsed["status"], "active");
        let progress = parsed["progress"].as_array().unwrap();
        assert_eq!(progress.len(), 3);
        assert_eq!(progress[0]["state"], "active");
        assert_eq!(progress[1]["state"], "locked");
        assert!(progress[0].get("hint_penalty").is_some());
        assert!(body.to_lowercase().find("lowtide").is_none());
    }

    #[tokio::test]
    async fn locked_puzzle_content_and_attempts_are_denied() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::GET,
            "/v1/puzzles/intercepted-note",
            Some(&test.token),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::FORBIDDEN);
        assert_eq!(json(&body)["error"]["code"], "PUZZLE_LOCKED");
        assert!(!body.contains("EVIDENCE EXHIBIT 02-A"));

        let (status, _, _) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/intercepted-note/attempts",
            Some(&test.token),
            Some(NOTE_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn puzzle_two_unlocks_stop_the_countdown_and_terminal_is_backend_authoritative() {
        let test = test_app().await;
        solve(&test.app, &test.token, "breach-trail", BREACH_CORRECT).await;

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/intercepted-note/attempts",
            Some(&test.token),
            Some(NOTE_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let parsed = json(&body);
        assert_eq!(parsed["correct"], true);
        assert_eq!(parsed["matched"], 2);
        assert_eq!(parsed["points_awarded"], 300);
        assert_eq!(parsed["next_puzzle"], "stop-the-countdown");

        let (status, _, body) = call(
            &test.app,
            Method::GET,
            "/v1/puzzles/stop-the-countdown/terminal",
            Some(&test.token),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let parsed = json(&body);
        assert_eq!(parsed["stage"], 1);
        assert_eq!(parsed["status"], "running");
        assert_eq!(parsed["remaining_seconds"], 720);
        assert_eq!(parsed["output"].as_array().unwrap().len(), 0);

        let command =
            |command: &str| format!(r#"{{"command":"{}"}}"#, command.replace('"', "\\\""));
        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some(command("cat logs/auth.log")),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert!(output_text(&json(&body)).contains("203.0.113.66"));

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some(command("kill 101")),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert_eq!(json(&body)["penalty_count"], 1);
        assert_eq!(json(&body)["penalties_seconds"], 60);

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some(command("block 203.0.113.66")),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert_eq!(json(&body)["stage"], 2);
        assert_eq!(json(&body)["attacker_blocked"], true);

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some(command("disarm moxie1987")),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        assert_eq!(json(&body)["solved"], false);
        assert!(output_text(&json(&body)).contains("not exposed"));
    }

    #[tokio::test]
    async fn countdown_terminal_rejects_malformed_and_unknown_commands() {
        let test = test_app().await;
        solve(&test.app, &test.token, "breach-trail", BREACH_CORRECT).await;
        solve(&test.app, &test.token, "intercepted-note", NOTE_CORRECT).await;

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some("{\"command\":\"\"}".to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
        assert_eq!(json(&body)["error"]["code"], "VALIDATION_ERROR");

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/commands",
            Some(&test.token),
            Some("{\"command\":\"'; DROP TABLE countdown_runs; --\"}".to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(json(&body)["accepted"], false);
        assert!(output_text(&json(&body)).contains("command not found"));
    }

    #[tokio::test]
    async fn hints_for_locked_puzzles_do_not_leak_text() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/stop-the-countdown/hints",
            Some(&test.token),
            Some(r#"{"tier":1}"#.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::FORBIDDEN);
        assert!(!body.contains("hint 1"));
    }

    #[tokio::test]
    async fn incorrect_and_malformed_submissions_return_real_feedback() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(r#"{"attacker_ip":"203.0.113.9","compromised_account":"svc-berth","first_access_line":12}"#.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        let parsed = json(&body);
        assert_eq!(parsed["correct"], false);
        assert_eq!(parsed["matched"], 2);
        assert!(parsed.get("points_awarded").is_none());

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some("{".to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::UNPROCESSABLE_ENTITY);
        assert_eq!(json(&body)["error"]["code"], "VALIDATION_ERROR");

        let (status, _, _) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(format!("{{\"attacker_ip\":\"{}\"}}", "a".repeat(20_000))),
        )
        .await;
        assert_eq!(status, StatusCode::PAYLOAD_TOO_LARGE);
    }

    #[tokio::test]
    async fn duplicate_correct_submissions_award_points_once() {
        let test = test_app().await;
        solve(&test.app, &test.token, "breach-trail", BREACH_CORRECT).await;
        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(BREACH_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        let parsed = json(&body);
        assert_eq!(parsed["correct"], true);
        assert!(parsed.get("points_awarded").is_none());
        let session = test
            .sessions
            .find_by_token_hash(&crate::session::token::hash_session_token(&test.token))
            .await
            .unwrap()
            .unwrap();
        let progress = test.puzzles.get_session_progress(session.id).await.unwrap();
        assert_eq!(progress[0].awarded_points, 300);
    }

    #[tokio::test]
    async fn concurrent_correct_submissions_award_exactly_once() {
        let test = test_app().await;
        let app = test.app.clone();
        let token = test.token.clone();
        let mut handles = Vec::new();
        for _ in 0..8 {
            let app = app.clone();
            let token = token.clone();
            handles.push(tokio::spawn(async move {
                call(
                    &app,
                    Method::POST,
                    "/v1/puzzles/breach-trail/attempts",
                    Some(&token),
                    Some(BREACH_CORRECT.to_string()),
                )
                .await
            }));
        }
        let mut awards = 0;
        for handle in handles {
            let (status, _, body) = handle.await.unwrap();
            assert_eq!(status, StatusCode::OK, "{body}");
            if json(&body).get("points_awarded").is_some() {
                awards += 1;
            }
        }
        assert_eq!(awards, 1);
    }

    #[tokio::test]
    async fn progress_is_isolated_between_sessions() {
        let first = test_app().await;
        let second = test_app().await;
        solve(&first.app, &first.token, "breach-trail", BREACH_CORRECT).await;
        let (status, _, _) = call(
            &second.app,
            Method::GET,
            "/v1/puzzles/intercepted-note",
            Some(&second.token),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::FORBIDDEN);
    }

    #[tokio::test]
    async fn hints_are_ordered_idempotent_and_reduce_the_score() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/hints",
            Some(&test.token),
            Some(r#"{"tier":2}"#.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::CONFLICT);
        assert_eq!(json(&body)["error"]["code"], "HINT_SEQUENCE");

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/hints",
            Some(&test.token),
            Some(r#"{"tier":1}"#.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK, "{body}");
        let parsed = json(&body);
        assert_eq!(parsed["cost"], 15);
        assert_eq!(parsed["charged"], true);
        assert!(parsed["text"].as_str().unwrap().contains("hint 1"));

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/hints",
            Some(&test.token),
            Some(r#"{"tier":1}"#.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(json(&body)["charged"], false);

        let (status, _, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(BREACH_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(json(&body)["points_awarded"], 285);
    }

    #[tokio::test]
    async fn debrief_is_unavailable_until_completion() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::GET,
            "/v1/debrief",
            Some(&test.token),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::CONFLICT);
        assert_eq!(json(&body)["error"]["code"], "MISSION_INCOMPLETE");
    }

    #[tokio::test]
    async fn attempts_are_rate_limited() {
        let test = test_app_with_limiter(AbuseLimiter::production()).await;
        let (status, _, _) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(BREACH_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::OK);
        let (status, headers, body) = call(
            &test.app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&test.token),
            Some(BREACH_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::TOO_MANY_REQUESTS);
        assert!(headers.get(header::RETRY_AFTER).is_some());
        assert_eq!(json(&body)["error"]["code"], "RATE_LIMITED");
    }

    #[tokio::test]
    async fn missing_session_is_rejected_without_answers() {
        let test = test_app().await;
        let (status, _, body) = call(
            &test.app,
            Method::GET,
            "/v1/puzzles/breach-trail",
            Some("not-a-token"),
            None,
        )
        .await;
        assert_eq!(status, StatusCode::UNAUTHORIZED);
        assert_eq!(json(&body)["error"]["code"], "SESSION_NOT_FOUND");
    }

    struct FailingPuzzleRepository {
        puzzle: PuzzleRecord,
    }

    #[async_trait::async_trait]
    impl PuzzleProgressRepository for FailingPuzzleRepository {
        async fn get_mission(
            &self,
            _mission_id: Uuid,
        ) -> Result<Option<MissionRecord>, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn default_mission(&self) -> Result<Option<MissionRecord>, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn initialize_session_progress(
            &self,
            _mission_id: Uuid,
            _session_id: Uuid,
        ) -> Result<(), StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn get_puzzle_by_slug(
            &self,
            _slug: &str,
        ) -> Result<Option<PuzzleRecord>, StoreError> {
            Ok(Some(self.puzzle.clone()))
        }
        async fn get_progress(
            &self,
            _session_id: Uuid,
            _puzzle_id: Uuid,
        ) -> Result<Option<ProgressRecord>, StoreError> {
            Ok(Some(ProgressRecord {
                state: "active".to_string(),
                wrong_attempts: 0,
                awarded_points: 0,
                revealed_hint_mask: 0,
                solved_at: None,
            }))
        }
        async fn get_session_progress(
            &self,
            _session_id: Uuid,
        ) -> Result<Vec<crate::persistence::ProgressView>, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn get_debrief(
            &self,
            _session_id: Uuid,
        ) -> Result<Option<crate::persistence::DebriefRecord>, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn reveal_hint(
            &self,
            _session_id: Uuid,
            _puzzle_id: Uuid,
            _tier: i32,
        ) -> Result<crate::persistence::HintOutcome, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn submit_attempt(
            &self,
            _session_id: Uuid,
            _puzzle_id: Uuid,
            _correct: bool,
            _matched_count: i32,
        ) -> Result<SubmitOutcome, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn countdown_state(
            &self,
            _session_id: Uuid,
            _puzzle_id: Uuid,
        ) -> Result<crate::persistence::CountdownSnapshot, StoreError> {
            Err(StoreError::Unavailable)
        }
        async fn countdown_command(
            &self,
            _session_id: Uuid,
            _puzzle_id: Uuid,
            _command: &str,
        ) -> Result<crate::persistence::CountdownSnapshot, StoreError> {
            Err(StoreError::Unavailable)
        }
    }

    #[tokio::test]
    async fn persistence_failure_is_not_reported_as_an_answer() {
        let sessions = Arc::new(InMemorySessionRepository::new());
        let session_repo: Arc<dyn SessionRepository + Send + Sync> = sessions.clone();
        let service = crate::session::service::SessionService::new(session_repo, 7200, 43200);
        let (token, _) = service.create_session(uuid::Uuid::new_v4()).await.unwrap();
        let failing = Arc::new(FailingPuzzleRepository {
            puzzle: PuzzleRecord {
                id: uuid::Uuid::new_v4(),
                mission_id: uuid::Uuid::new_v4(),
                slug: "breach-trail".to_string(),
                position: 1,
                category: "forensics".to_string(),
            },
        });
        let state = AppState {
            config: test_config(),
            db: Arc::new(crate::health::NoopDbHealth),
            session_repo: Some(sessions),
            puzzle_repo: Some(failing),
            limiter: AbuseLimiter::disabled(),
        };
        let app = app_router(state);
        let (status, _, body) = call(
            &app,
            Method::POST,
            "/v1/puzzles/breach-trail/attempts",
            Some(&token),
            Some(BREACH_CORRECT.to_string()),
        )
        .await;
        assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE, "{body}");
        assert!(!body.contains("points_awarded"));
        assert_eq!(json(&body)["error"]["code"], "INTERNAL");
    }
}
