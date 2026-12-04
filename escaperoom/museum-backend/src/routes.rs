//! HTTP routes. Every input is validated here as untrusted.
use crate::agents::Plaque;
use crate::cards::{CARDS, Card, Lang, Parts};
use crate::config::Config;
use crate::guard;
use crate::provider::Provider;
use crate::sign::{self, Signed};
use crate::store::{Item, Store, StoreError};
use axum::extract::{DefaultBodyLimit, State};
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use serde::Deserialize;
use serde_json::{Value, json};
use std::sync::Arc;

pub struct AppState {
    pub config: Config,
    pub provider: Option<Arc<dyn Provider>>,
    pub store: Option<Arc<dyn Store>>,
}

impl AppState {
    pub fn new(config: Config, provider: Option<Arc<dyn Provider>>, store: Option<Arc<dyn Store>>) -> AppState {
        AppState { config, provider, store }
    }
}

type App = State<Arc<AppState>>;

/// One error shape: a status and a short code. No details leak.
#[derive(Debug, PartialEq, Eq)]
pub struct ApiError(StatusCode, &'static str);

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        (self.0, Json(json!({ "error": self.1 }))).into_response()
    }
}

const BAD: ApiError = ApiError(StatusCode::BAD_REQUEST, "bad_request");
const READ_ONLY: ApiError = ApiError(StatusCode::FORBIDDEN, "read_only");
const RATE: ApiError = ApiError(StatusCode::TOO_MANY_REQUESTS, "rate_limited");
const DOWN: ApiError = ApiError(StatusCode::SERVICE_UNAVAILABLE, "unavailable");

impl From<StoreError> for ApiError {
    fn from(e: StoreError) -> ApiError {
        match e {
            StoreError::GalleryFull => ApiError(StatusCode::CONFLICT, "gallery_full"),
            StoreError::Unavailable => DOWN,
        }
    }
}

pub fn router(state: Arc<AppState>) -> Router {
    Router::new()
        .route("/api/status", get(status))
        .route("/api/ask", post(ask))
        .route("/api/challenge", post(challenge))
        .route("/api/atelier", post(atelier))
        .route("/api/letter", post(letter))
        .route("/api/keep", post(keep))
        .route("/api/room/sign", post(room_sign))
        .route("/api/room/publish", post(room_publish))
        .route("/api/room/report", post(room_report))
        .layer(DefaultBodyLimit::max(8 * 1024))
        .with_state(state)
}

async fn status(State(app): App) -> Json<Value> {
    let flags = match &app.store {
        Some(store) => store.flags().await.ok(),
        None => None,
    };
    let configured = app.provider.as_ref().is_some_and(|p| p.is_configured());
    let ai = if configured && !app.config.kill_switch() && flags.is_some_and(|f| f.ai_enabled) {
        "live"
    } else {
        "resting"
    };
    let data = match flags {
        None => "local",
        Some(f)
            if (f.stats_write_enabled && app.config.stats_write()) || (f.gallery_write_enabled && app.config.gallery_write()) =>
        {
            "live"
        }
        Some(_) => "readonly",
    };
    let simulated = app.provider.as_ref().is_some_and(|p| p.source() == "mock");
    Json(json!({ "ai": ai, "data": data, "simulated": simulated }))
}

/// Refuses a browser on another site. Requests without an Origin (tools) are bounded by the caps.
fn same_origin(app: &AppState, headers: &HeaderMap) -> Result<(), ApiError> {
    match (
        app.config.allowed_origin(),
        headers.get(header::ORIGIN).and_then(|v| v.to_str().ok()),
    ) {
        (Some(allowed), Some(origin)) if origin != allowed => Err(ApiError(StatusCode::FORBIDDEN, "origin")),
        _ => Ok(()),
    }
}

fn card(id: &str) -> Result<&'static Card, ApiError> {
    CARDS.get(id).ok_or(BAD)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct AskBody {
    exhibit_id: String,
    lang: Lang,
    question: String,
}

async fn ask(State(app): App, headers: HeaderMap, Json(body): Json<AskBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    let card = card(&body.exhibit_id)?;
    // A refused question gets a normal pre-written answer, not an error.
    let line = match guard::question(&body.question, app.config.max_input_chars()) {
        Ok(q) => app.ask(card, body.lang, &q).await,
        Err(_) => return Ok(Json(json!({ "text": body.lang.pick("Je ne réponds qu'aux questions sur ce musée. Essayez : pourquoi cela compte, ou qui l'a fait.", "I only answer questions about this museum. Try: why it matters, or who did it."), "source": "prewritten", "mark": "refusal", "reason": "rejected" })).into_response()),
    };
    Ok(Json(line).into_response())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct ChallengeBody {
    exhibit_id: String,
    lang: Lang,
}

async fn challenge(State(app): App, headers: HeaderMap, Json(body): Json<ChallengeBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    Ok(Json(app.challenge(card(&body.exhibit_id)?, body.lang).await).into_response())
}

fn sign_plaque(app: &AppState, plaque: &Plaque) -> Option<Signed> {
    // Only text that passes the Gardienne is ever signed.
    plaque.check().ok()?;
    sign::sign(app.config.signing_secret()?, serde_json::to_string(plaque).ok()?, sign::now())
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct AtelierBody {
    parts: Vec<u8>,
    lang: Lang,
    #[serde(default)]
    word: String,
}

async fn atelier(State(app): App, headers: HeaderMap, Json(body): Json<AtelierBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    let parts = Parts::parse(&body.parts).ok_or(BAD)?;
    // A refused word is simply not used.
    let word = guard::word(&body.word).unwrap_or(None);
    let dispute = app.dispute(body.lang, parts, word.as_deref()).await;
    let signed = sign_plaque(&app, &dispute.plaque);
    Ok(Json(json!({ "turns": dispute.turns, "plaque": dispute.plaque, "signed": signed })).into_response())
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct LetterBody {
    lang: Lang,
    kept: Vec<String>,
    parts: Option<Vec<u8>>,
}

async fn letter(State(app): App, headers: HeaderMap, Json(body): Json<LetterBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    if body.kept.len() > CARDS.exhibits.len() {
        return Err(BAD);
    }
    let kept = CARDS
        .exhibits
        .iter()
        .filter(|c| body.kept.contains(&c.id))
        .collect::<Vec<_>>();
    let parts = match body.parts {
        Some(p) => Some(Parts::parse(&p).ok_or(BAD)?),
        None => None,
    };
    Ok(Json(app.letter(body.lang, &kept, parts).await).into_response())
}

fn store(app: &AppState) -> Result<&Arc<dyn Store>, ApiError> {
    app.store.as_ref().ok_or(DOWN)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
struct KeepBody {
    exhibit_id: String,
}

async fn keep(State(app): App, headers: HeaderMap, Json(body): Json<KeepBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    let card = card(&body.exhibit_id)?;
    let store = store(&app)?;
    if !app.config.stats_write() || !store.flags().await?.stats_write_enabled {
        return Err(READ_ONLY);
    }
    if !store.burst("keep", 60, 60).await? {
        return Err(RATE);
    }
    let count = store.bump(&card.id).await?;
    Ok(Json(json!({ "count": count })).into_response())
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct SignBody {
    parts: Vec<u8>,
    lang: Lang,
}

/// Signs an invention assembled without AI.
async fn room_sign(State(app): App, headers: HeaderMap, Json(body): Json<SignBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    let plaque = Plaque::assembly(body.lang, Parts::parse(&body.parts).ok_or(BAD)?);
    let signed = sign_plaque(&app, &plaque).ok_or(DOWN)?;
    Ok(Json(json!({ "plaque": plaque, "signed": signed })).into_response())
}

async fn room_publish(State(app): App, headers: HeaderMap, Json(signed): Json<Signed>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    let secret = app.config.signing_secret().ok_or(DOWN)?;
    if !sign::verify(secret, &signed, sign::now()) {
        return Err(ApiError(StatusCode::FORBIDDEN, "signature"));
    }
    let plaque: Plaque = serde_json::from_str(&signed.data).map_err(|_| BAD)?;
    plaque
        .check()
        .map_err(|_| ApiError(StatusCode::UNPROCESSABLE_ENTITY, "rejected"))?;
    let parts = Parts::parse(&plaque.parts.map(|p| p.min(255) as u8)).ok_or(BAD)?;
    let store = store(&app)?;
    if !app.config.gallery_write() || !store.flags().await?.gallery_write_enabled {
        return Err(READ_ONLY);
    }
    if !store.burst("publish", app.config.publish_burst(), 60).await? {
        return Err(RATE);
    }
    if !store.burst("publish-day", app.config.publish_daily_cap(), 86_400).await? {
        return Err(ApiError(StatusCode::CONFLICT, "gallery_full"));
    }
    let item = Item {
        lang: plaque.lang,
        name: plaque.name,
        plaque: plaque.plaque,
        limit_text: plaque.limit,
        parts: parts.0,
        inspiration_id: plaque.inspiration_id,
        origin: if plaque.origin == "agents" { "agents" } else { "assembly" },
    };
    let id = store.publish(&item, app.config.gallery_max_visible()).await?;
    Ok(Json(json!({ "id": id })).into_response())
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct ReportBody {
    id: String,
}

fn is_uuid(s: &str) -> bool {
    s.len() == 36
        && s.char_indices().all(|(i, c)| {
            if [8, 13, 18, 23].contains(&i) {
                c == '-'
            } else {
                c.is_ascii_hexdigit()
            }
        })
}

async fn room_report(State(app): App, headers: HeaderMap, Json(body): Json<ReportBody>) -> Result<Response, ApiError> {
    same_origin(&app, &headers)?;
    if !is_uuid(&body.id) {
        return Err(BAD);
    }
    let store = store(&app)?;
    if !store.burst("report", 30, 60).await? {
        return Err(RATE);
    }
    let status = store.report(&body.id).await?;
    Ok(Json(json!({ "status": status })).into_response())
}
