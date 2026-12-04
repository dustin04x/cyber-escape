#![allow(dead_code)]
mod abuse;
mod config;
mod countdown;
mod domain;
mod error;
mod health;
mod persistence;
mod puzzle;
mod routes;
mod session;

use crate::abuse::AbuseLimiter;
use crate::config::Config;
use crate::health::{AppState, NoopDbHealth};
use axum::http::{HeaderMap, HeaderValue, StatusCode};
use axum::response::IntoResponse;
use axum::routing::get;
use std::net::SocketAddr;
use std::sync::Arc;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

async fn spike_cookie() -> impl IntoResponse {
    let mut headers = HeaderMap::new();
    headers.insert(
        axum::http::header::SET_COOKIE,
        HeaderValue::from_static(
            "ce_spike=dev; Path=/api/cyber; HttpOnly; SameSite=Lax; Max-Age=60",
        ),
    );
    (StatusCode::OK, headers, "spike cookie issued")
}

#[tokio::main]
async fn main() {
    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::new(
            std::env::var("RUST_LOG").unwrap_or_else(|_| "info".into()),
        ))
        .with(tracing_subscriber::fmt::layer().json())
        .init();

    let config = match Config::from_env() {
        Ok(config) => config,
        Err(err) => {
            tracing::error!(error = %err, "invalid configuration");
            std::process::exit(1);
        }
    };

    let port = config.port;

    #[allow(unused_mut)]
    let mut db: Arc<dyn crate::health::DbHealthCheck + Send + Sync> = Arc::new(NoopDbHealth);

    #[allow(unused_mut)]
    let mut session_repo: Option<Arc<dyn crate::persistence::SessionRepository + Send + Sync>> =
        None;
    #[allow(unused_mut)]
    let mut puzzle_repo: Option<
        Arc<dyn crate::persistence::PuzzleProgressRepository + Send + Sync>,
    > = None;

    #[cfg(feature = "database")]
    if let Some(database_url) = &config.database_url {
        match crate::health::SqlxDbHealth::new(database_url, config.db_connect_timeout).await {
            Ok(checker) => db = Arc::new(checker),
            Err(err) => {
                tracing::error!(error = %err, "database configuration invalid");
                std::process::exit(1);
            }
        }
    }

    #[cfg(feature = "database")]
    if let Some(database_url) = &config.database_url {
        match crate::persistence::sqlx::SqlxSessionRepository::new(
            database_url,
            5,
            config.db_connect_timeout,
        )
        .await
        {
            Ok(repo) => {
                let pool = repo.pool().clone();
                session_repo = Some(Arc::new(repo));
                puzzle_repo = Some(Arc::new(
                    crate::persistence::sqlx::SqlxPuzzleRepository::new(pool),
                ));
            }
            Err(err) => {
                tracing::error!(error = %err, "database configuration invalid");
                std::process::exit(1);
            }
        }
    }

    let session_repo: Arc<dyn crate::persistence::SessionRepository + Send + Sync> =
        match session_repo {
            Some(repo) => repo,
            None => Arc::new(crate::persistence::InMemorySessionRepository::new()),
        };
    let puzzle_repo: Arc<
        dyn crate::persistence::PuzzleProgressRepository + Send + Sync,
    > = match puzzle_repo {
        Some(repo) => repo,
        None => Arc::new(crate::persistence::InMemoryPuzzleRepository::new()),
    };

    let state = AppState {
        config: Arc::new(config.clone()),
        db,
        session_repo: Some(session_repo),
        puzzle_repo: Some(puzzle_repo),
        limiter: AbuseLimiter::production(),
    };

    let mut app = crate::routes::app_router(state);
    if matches!(config.app_env, crate::config::AppEnv::Dev) {
        app = app.route("/v1/_spike/cookie", get(spike_cookie));
    }

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!(%addr, "starting cyber-escape backend");
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
