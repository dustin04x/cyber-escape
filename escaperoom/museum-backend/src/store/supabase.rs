//! Supabase over its REST interface with the secret key (there is no official Rust client).
//! Every write is a call to one of the server-only SQL functions.
use super::{Flags, Item, Store, StoreError};
use async_trait::async_trait;
use serde_json::{Value, json};
use std::sync::Mutex;
use std::time::{Duration, Instant};

const FLAG_CACHE: Duration = Duration::from_secs(10);

pub struct Supabase {
    base: String,
    key: String,
    http: reqwest::Client,
    cache: Mutex<Option<(Instant, Flags)>>,
}

impl Supabase {
    pub fn new(url: &str, key: &str) -> Supabase {
        let http = reqwest::Client::builder()
            .timeout(Duration::from_secs(4))
            .build()
            .unwrap_or_default();
        Supabase {
            base: url.trim_end_matches('/').to_string(),
            key: key.to_string(),
            http,
            cache: Mutex::new(None),
        }
    }

    fn authorised(&self, request: reqwest::RequestBuilder) -> reqwest::RequestBuilder {
        let request = request.header("apikey", &self.key);
        // Legacy keys are JWTs and are also sent as a bearer token. New secret keys are not JWTs.
        if self.key.starts_with("eyJ") {
            request.bearer_auth(&self.key)
        } else {
            request
        }
    }

    async fn send(&self, request: reqwest::RequestBuilder) -> Result<Value, StoreError> {
        let response = self.authorised(request).send().await.map_err(|_| StoreError::Unavailable)?;
        let status = response.status();
        let body = response.text().await.map_err(|_| StoreError::Unavailable)?;
        if !status.is_success() {
            if body.contains("gallery_full") {
                return Err(StoreError::GalleryFull);
            }
            eprintln!("store: request failed with status {}", status.as_u16());
            return Err(StoreError::Unavailable);
        }
        if body.is_empty() {
            return Ok(Value::Null);
        }
        serde_json::from_str(&body).map_err(|_| StoreError::Unavailable)
    }

    async fn rpc(&self, function: &str, args: Value) -> Result<Value, StoreError> {
        self.send(self.http.post(format!("{}/rest/v1/rpc/{function}", self.base)).json(&args))
            .await
    }
}

#[async_trait]
impl Store for Supabase {
    async fn flags(&self) -> Result<Flags, StoreError> {
        if let Some((at, flags)) = *self.cache.lock().unwrap_or_else(|e| e.into_inner())
            && at.elapsed() < FLAG_CACHE
        {
            return Ok(flags);
        }
        let rows = self
            .send(
                self.http
                    .get(format!("{}/rest/v1/feature_flags?select=key,enabled", self.base)),
            )
            .await?;
        let rows = rows.as_array().ok_or(StoreError::Unavailable)?;
        // A missing row means off.
        let on = |key: &str| rows.iter().any(|r| r["key"] == key && r["enabled"] == true);
        let flags = Flags {
            ai_enabled: on("ai_enabled"),
            gallery_write_enabled: on("gallery_write_enabled"),
            stats_write_enabled: on("stats_write_enabled"),
        };
        *self.cache.lock().unwrap_or_else(|e| e.into_inner()) = Some((Instant::now(), flags));
        Ok(flags)
    }
    async fn ai_reserve(&self, call_cap: i64, token_cap: i64) -> Result<bool, StoreError> {
        let v = self
            .rpc(
                "ai_budget_reserve",
                json!({ "p_call_cap": call_cap, "p_token_cap": token_cap }),
            )
            .await?;
        v.as_bool().ok_or(StoreError::Unavailable)
    }
    async fn ai_add_tokens(&self, tokens: i64) -> Result<(), StoreError> {
        self.rpc("ai_budget_add_tokens", json!({ "p_tokens": tokens }))
            .await
            .map(|_| ())
    }
    async fn burst(&self, route: &str, limit: i64, window_seconds: i64) -> Result<bool, StoreError> {
        let v = self
            .rpc(
                "burst_reserve",
                json!({ "p_route": route, "p_limit": limit, "p_window_seconds": window_seconds }),
            )
            .await?;
        v.as_bool().ok_or(StoreError::Unavailable)
    }
    async fn bump(&self, exhibit_id: &str) -> Result<i64, StoreError> {
        let v = self.rpc("bump_exhibit_stat", json!({ "p_exhibit_id": exhibit_id })).await?;
        v.as_i64().ok_or(StoreError::Unavailable)
    }
    async fn report(&self, id: &str) -> Result<Option<String>, StoreError> {
        let v = self.rpc("report_gallery_item", json!({ "p_id": id })).await?;
        Ok(v.as_str().map(String::from))
    }
    async fn publish(&self, item: &Item, visible_cap: i64) -> Result<String, StoreError> {
        let args = json!({
            "p_lang": item.lang, "p_name": item.name, "p_plaque": item.plaque, "p_limit_text": item.limit_text,
            "p_parts": item.parts, "p_inspiration_id": item.inspiration_id, "p_origin": item.origin, "p_visible_cap": visible_cap,
        });
        let v = self.rpc("publish_gallery_item", args).await?;
        v.as_str().map(String::from).ok_or(StoreError::Unavailable)
    }
}
