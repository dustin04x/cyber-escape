//! Local server. On Vercel the entry point is api/index.rs instead.
use nuit_backend::{app, config::Config};

#[tokio::main]
async fn main() -> Result<(), std::io::Error> {
    let config = Config::from_env();
    let port = std::env::var("PORT").ok().and_then(|p| p.parse::<u16>().ok()).unwrap_or(8080);
    config.log_summary();
    let listener = tokio::net::TcpListener::bind(("127.0.0.1", port)).await?;
    println!("API on http://127.0.0.1:{port}/api/status");
    axum::serve(listener, app(config)).await
}
