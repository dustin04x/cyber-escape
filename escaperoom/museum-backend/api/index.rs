//! Vercel Function: the whole axum router. vercel.json rewrites /api/* here.
use nuit_backend::{app, config::Config};
use tower::ServiceBuilder;
use vercel_runtime::{Error, axum::VercelLayer};

#[tokio::main]
async fn main() -> Result<(), Error> {
    let service = ServiceBuilder::new()
        .layer(VercelLayer::new())
        .service(app(Config::from_env()));
    vercel_runtime::run(service).await
}
