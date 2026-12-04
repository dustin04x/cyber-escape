use crate::config::Config;
use axum::{extract::State, http::StatusCode, Json};
use serde::Serialize;
use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, serde::Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum DbStatus {
    Connected,
    Disconnected,
    NotConfigured,
}

#[derive(Serialize, serde::Deserialize)]
pub struct HealthResponse {
    pub status: String,
    pub database: DbStatus,
}

pub trait DbHealthCheck: Send + Sync {
    fn ping(&self) -> Pin<Box<dyn Future<Output = DbStatus> + Send + '_>>;
}

pub struct NoopDbHealth;

impl DbHealthCheck for NoopDbHealth {
    fn ping(&self) -> Pin<Box<dyn Future<Output = DbStatus> + Send + '_>> {
        Box::pin(async { DbStatus::NotConfigured })
    }
}

#[cfg(feature = "database")]
pub struct SqlxDbHealth {
    pool: sqlx::PgPool,
    timeout: std::time::Duration,
}

#[cfg(feature = "database")]
impl SqlxDbHealth {
    pub async fn new(
        database_url: &str,
        timeout: std::time::Duration,
    ) -> Result<Self, sqlx::Error> {
        let pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .acquire_timeout(timeout)
            .connect(database_url)
            .await?;
        Ok(Self { pool, timeout })
    }
}

#[cfg(feature = "database")]
impl DbHealthCheck for SqlxDbHealth {
    fn ping(&self) -> Pin<Box<dyn Future<Output = DbStatus> + Send + '_>> {
        let pool = self.pool.clone();
        let timeout = self.timeout;
        Box::pin(async move {
            let result =
                tokio::time::timeout(timeout, sqlx::query("SELECT 1").execute(&pool)).await;
            match result {
                Ok(Ok(_)) => DbStatus::Connected,
                _ => DbStatus::Disconnected,
            }
        })
    }
}

#[derive(Clone)]
pub struct AppState {
    #[allow(dead_code)]
    pub config: Arc<Config>,
    pub db: Arc<dyn DbHealthCheck + Send + Sync>,
    pub session_repo: Option<Arc<dyn crate::persistence::SessionRepository + Send + Sync>>,
    pub puzzle_repo: Option<Arc<dyn crate::persistence::PuzzleProgressRepository + Send + Sync>>,
    pub limiter: crate::abuse::AbuseLimiter,
}

pub async fn health_handler(State(state): State<AppState>) -> (StatusCode, Json<HealthResponse>) {
    let database = state.db.ping().await;
    let status_code = match database {
        DbStatus::Disconnected => StatusCode::SERVICE_UNAVAILABLE,
        _ => StatusCode::OK,
    };
    (
        status_code,
        Json(HealthResponse {
            status: "ok".to_string(),
            database,
        }),
    )
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;
    use axum::http::Request;
    use axum::routing::get;
    use axum::Router;
    use tower::ServiceExt;

    struct MockDb {
        status: DbStatus,
    }

    impl DbHealthCheck for MockDb {
        fn ping(&self) -> Pin<Box<dyn Future<Output = DbStatus> + Send + '_>> {
            let status = self.status;
            Box::pin(async move { status })
        }
    }

    async fn call_health(db_status: DbStatus) -> (StatusCode, HealthResponse) {
        let config = Arc::new(crate::config::Config {
            app_env: crate::config::AppEnv::Dev,
            port: 8080,
            allowed_origins: vec![],
            cookie_secure: false,
            database_url: None,
            db_connect_timeout: std::time::Duration::from_secs(2),
        });
        let state = AppState {
            config,
            db: Arc::new(MockDb { status: db_status }),
            session_repo: None,
            puzzle_repo: None,
            limiter: crate::abuse::AbuseLimiter::disabled(),
        };
        let app = Router::new()
            .route("/v1/health", get(health_handler))
            .with_state(state);
        let response = app
            .oneshot(
                Request::builder()
                    .uri("/v1/health")
                    .body(Body::empty())
                    .unwrap(),
            )
            .await
            .unwrap();
        let status = response.status();
        let body = axum::body::to_bytes(response.into_body(), usize::MAX)
            .await
            .unwrap();
        let parsed: HealthResponse = serde_json::from_slice::<HealthResponse>(&body).unwrap();
        (status, parsed)
    }

    #[tokio::test]
    async fn health_reports_not_configured() {
        let (status, body) = call_health(DbStatus::NotConfigured).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(body.database, DbStatus::NotConfigured);
    }

    #[tokio::test]
    async fn health_reports_connected() {
        let (status, body) = call_health(DbStatus::Connected).await;
        assert_eq!(status, StatusCode::OK);
        assert_eq!(body.database, DbStatus::Connected);
    }

    #[tokio::test]
    async fn health_reports_disconnected_as_unavailable() {
        let (status, body) = call_health(DbStatus::Disconnected).await;
        assert_eq!(status, StatusCode::SERVICE_UNAVAILABLE);
        assert_eq!(body.database, DbStatus::Disconnected);
    }
}
