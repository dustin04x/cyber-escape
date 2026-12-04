//! The Supabase store against a stub on 127.0.0.1. The SQL itself is tested on an in-process
//! Postgres in web/tests/server.
use axum::extract::Path;
use axum::http::{HeaderMap, StatusCode};
use axum::routing::{get, post};
use axum::{Json, Router};
use nuit_backend::store::{Store, StoreError, supabase::Supabase};
use serde_json::{Value, json};

async fn rpc(Path(name): Path<String>, headers: HeaderMap, Json(args): Json<Value>) -> (StatusCode, Json<Value>) {
    if headers.get("apikey").and_then(|v| v.to_str().ok()) != Some("stub-secret") || headers.contains_key("authorization") {
        return (StatusCode::UNAUTHORIZED, Json(json!({})));
    }
    let reply = match name.as_str() {
        "ai_budget_reserve" => json!(args["p_call_cap"] == 5),
        "bump_exhibit_stat" => json!(3),
        "publish_gallery_item" => return (StatusCode::BAD_REQUEST, Json(json!({ "message": "gallery_full" }))),
        _ => return (StatusCode::INTERNAL_SERVER_ERROR, Json(json!({}))),
    };
    (StatusCode::OK, Json(reply))
}

#[tokio::test]
async fn calls_the_server_only_functions_with_the_key_and_maps_errors() {
    let flags =
        || async { Json(json!([{ "key": "ai_enabled", "enabled": true }, { "key": "stats_write_enabled", "enabled": false }])) };
    let app = Router::new()
        .route("/rest/v1/feature_flags", get(flags))
        .route("/rest/v1/rpc/{name}", post(rpc));
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}/", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await });

    let store = Supabase::new(&url, "stub-secret");
    let flags = store.flags().await.unwrap();
    // A missing row means off.
    assert_eq!(
        (flags.ai_enabled, flags.stats_write_enabled, flags.gallery_write_enabled),
        (true, false, false)
    );
    assert_eq!(store.ai_reserve(5, 10).await, Ok(true));
    assert_eq!(store.ai_reserve(4, 10).await, Ok(false));
    assert_eq!(store.bump("dart").await, Ok(3));
    assert_eq!(store.burst("x", 1, 60).await, Err(StoreError::Unavailable));
    let item = nuit_backend::store::Item {
        lang: nuit_backend::cards::Lang::Fr,
        name: "n".into(),
        plaque: "p".into(),
        limit_text: "l".into(),
        parts: [0, 0, 0],
        inspiration_id: "paris".into(),
        origin: "assembly",
    };
    assert_eq!(store.publish(&item, 1).await, Err(StoreError::GalleryFull));
    assert_eq!(
        Supabase::new("http://127.0.0.1:9", "k").flags().await,
        Err(StoreError::Unavailable)
    );
}
