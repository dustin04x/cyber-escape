//! The Foundry provider against a stub on 127.0.0.1. Nothing here touches the network, and
//! none of it proves that a live Foundry deployment behaves the same.
use axum::extract::State;
use axum::http::{HeaderMap, StatusCode};
use axum::routing::post;
use axum::{Json, Router};
use nuit_backend::cards::Lang;
use nuit_backend::config::Config;
use nuit_backend::provider::foundry::{Foundry, missing};
use nuit_backend::provider::{Provider, ProviderError, Request, Role};
use serde_json::{Value, json};
use std::sync::{Arc, Mutex};

type Script = Arc<Mutex<(Vec<(u16, Value)>, Vec<(String, Value)>)>>;

async fn handler(State(script): State<Script>, headers: HeaderMap, Json(body): Json<Value>) -> (StatusCode, Json<Value>) {
    let (status, reply) = {
        let mut s = script.lock().unwrap();
        let key = headers
            .get("api-key")
            .and_then(|v| v.to_str().ok())
            .unwrap_or_default()
            .to_string();
        s.1.push((key, body));
        if s.0.len() > 1 { s.0.remove(0) } else { s.0[0].clone() }
    };
    if status == 0 {
        tokio::time::sleep(std::time::Duration::from_secs(2)).await;
    }
    (
        StatusCode::from_u16(if status == 0 { 200 } else { status }).unwrap(),
        Json(reply),
    )
}

async fn stub(replies: Vec<(u16, Value)>) -> (Foundry, Script) {
    let script: Script = Arc::new(Mutex::new((replies, Vec::new())));
    let app = Router::new()
        .route("/api/projects/p/openai/v1/responses", post(handler))
        .with_state(script.clone());
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let endpoint = format!("http://{}/api/projects/p", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await });
    let config = Config::from_vars([
        ("FOUNDRY_PROJECT_ENDPOINT", endpoint.as_str()),
        ("FOUNDRY_MODEL_DEPLOYMENT", "test-model"),
        ("FOUNDRY_API_KEY", "stub-key"),
        ("AI_TIMEOUT_MS", "500"),
    ]);
    (Foundry::from_config(&config), script)
}

fn request() -> Request {
    Request {
        role: Role::Lune,
        lang: Lang::En,
        input: json!({ "exhibitId": "dart", "visitorQuestion": "zorglub" }),
    }
}

fn message(text: &str) -> Value {
    json!({ "status": "completed", "usage": { "total_tokens": 7 },
        "output": [{ "type": "message", "content": [{ "type": "output_text", "text": text }] }] })
}

#[tokio::test]
async fn runs_a_function_call_round_then_parses_the_answer() {
    let call = json!({ "status": "completed", "usage": { "total_tokens": 5 },
        "output": [{ "type": "function_call", "call_id": "c1", "name": "get_exhibit", "arguments": "{\"id\":\"dart\"}" }] });
    let (foundry, script) = stub(vec![(200, call), (200, message("```json\n{\"line\":\"ok\"}\n```"))]).await;
    let reply = foundry.run(&request()).await.unwrap();
    assert_eq!((reply.output, reply.tokens), (json!({ "line": "ok" }), 12));
    let seen = &script.lock().unwrap().1;
    assert_eq!(seen[0].0, "stub-key");
    assert_eq!(seen[0].1["model"], "test-model");
    assert_eq!(seen[0].1["store"], false);
    assert!(!seen[0].1["instructions"].as_str().unwrap().contains("zorglub"));
    let output = seen[1].1["input"][2]["output"].as_str().unwrap();
    assert!(output.contains("33 minutes"), "{output}");
}

#[tokio::test]
async fn maps_every_failure() {
    use ProviderError::*;
    let filtered = json!({ "status": "incomplete", "incomplete_details": { "reason": "content_filter" } });
    let cases = [
        (429, json!({}), RateLimited),
        (403, json!({ "error": { "message": "Out of call volume quota" } }), Quota),
        (400, json!({ "error": { "code": "content_filter" } }), Filtered),
        (401, json!({}), Unconfigured),
        (500, json!({}), Unavailable),
        (200, filtered, Filtered),
        (200, message("no json here"), BadOutput),
        (0, message("{}"), Timeout),
    ];
    for (status, body, expected) in cases {
        let (foundry, _) = stub(vec![(status, body)]).await;
        assert_eq!(foundry.run(&request()).await.unwrap_err(), expected, "{status}");
    }
}

#[tokio::test]
async fn endless_function_calls_stop() {
    let call = json!({ "status": "completed", "output": [{ "type": "function_call", "call_id": "c", "name": "list_exhibits", "arguments": "{}" }] });
    let (foundry, script) = stub(vec![(200, call)]).await;
    assert_eq!(foundry.run(&request()).await.unwrap_err(), ProviderError::BadOutput);
    assert_eq!(script.lock().unwrap().1.len(), 4);
}

#[tokio::test]
async fn missing_variables_are_named_and_nothing_is_called() {
    let config = Config::from_vars([("FOUNDRY_API_KEY", "k")]);
    assert_eq!(missing(&config), ["FOUNDRY_PROJECT_ENDPOINT", "FOUNDRY_MODEL_DEPLOYMENT"]);
    let foundry = Foundry::from_config(&config);
    assert!(!foundry.is_configured());
    assert_eq!(foundry.run(&request()).await.unwrap_err(), ProviderError::Unconfigured);
    let partial = Config::from_vars([
        ("FOUNDRY_PROJECT_ENDPOINT", "https://x"),
        ("FOUNDRY_MODEL_DEPLOYMENT", "m"),
        ("AZURE_TENANT_ID", "t"),
    ]);
    assert_eq!(missing(&partial), ["AZURE_CLIENT_ID", "AZURE_CLIENT_SECRET"]);
    let clear_text = Config::from_vars([
        ("FOUNDRY_PROJECT_ENDPOINT", "http://remote.example"),
        ("FOUNDRY_MODEL_DEPLOYMENT", "m"),
        ("FOUNDRY_API_KEY", "k"),
    ]);
    assert!(!Foundry::from_config(&clear_text).is_configured());
}
