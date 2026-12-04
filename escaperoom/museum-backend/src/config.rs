//! Everything read from the environment, in one place. Every name is in .env.example.
//! Values are never logged.
use std::collections::HashMap;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProviderKind {
    None,
    Mock,
    Foundry,
}

#[derive(Debug, Clone, Default)]
pub struct Config {
    vars: HashMap<String, String>,
}

impl Config {
    pub fn from_env() -> Config {
        Config::from_vars(std::env::vars())
    }

    pub fn from_vars<K: Into<String>, V: Into<String>>(vars: impl IntoIterator<Item = (K, V)>) -> Config {
        let vars = vars
            .into_iter()
            .map(|(k, v)| (k.into(), v.into().trim().to_string()))
            .filter(|(_, v): &(String, String)| !v.is_empty())
            .collect();
        Config { vars }
    }

    pub fn get(&self, name: &str) -> Option<&str> {
        self.vars.get(name).map(String::as_str)
    }

    fn number(&self, name: &str, default: i64) -> i64 {
        self.get(name).and_then(|v| v.parse().ok()).unwrap_or(default)
    }

    pub fn is_preview(&self) -> bool {
        self.get("VERCEL_ENV") == Some("preview")
    }

    pub fn on_vercel(&self) -> bool {
        self.get("VERCEL").is_some() || self.get("VERCEL_ENV").is_some()
    }

    /// Preview deployments use the mock provider unless explicitly allowed.
    pub fn provider(&self) -> ProviderKind {
        if self.is_preview() && self.get("ALLOW_LIVE_AI_IN_PREVIEW") != Some("1") {
            return ProviderKind::Mock;
        }
        match self.get("AI_PROVIDER") {
            Some("mock") => ProviderKind::Mock,
            Some("foundry") => ProviderKind::Foundry,
            _ => ProviderKind::None,
        }
    }

    pub fn kill_switch(&self) -> bool {
        self.get("AI_KILL_SWITCH") == Some("1")
    }
    pub fn gallery_write(&self) -> bool {
        match self.get("GALLERY_WRITE") {
            Some(v) => v == "on",
            // Preview is read only unless switched on.
            None => !self.is_preview(),
        }
    }
    pub fn stats_write(&self) -> bool {
        match self.get("STATS_WRITE") {
            Some(v) => v == "on",
            None => !self.is_preview(),
        }
    }

    pub fn max_output_tokens(&self) -> i64 {
        self.number("AI_MAX_OUTPUT_TOKENS", 800)
    }
    pub fn timeout_ms(&self) -> u64 {
        self.number("AI_TIMEOUT_MS", 8000).clamp(100, 30_000) as u64
    }
    pub fn max_input_chars(&self) -> usize {
        self.number("AI_MAX_INPUT_CHARS", 160).clamp(1, 160) as usize
    }
    pub fn daily_call_cap(&self) -> i64 {
        self.number("AI_DAILY_CALL_CAP", 500)
    }
    pub fn daily_token_cap(&self) -> i64 {
        self.number("AI_DAILY_TOKEN_CAP", 300_000)
    }
    pub fn ai_burst(&self) -> i64 {
        self.number("AI_BURST_PER_MINUTE", 30)
    }
    pub fn publish_daily_cap(&self) -> i64 {
        self.number("PUBLISH_DAILY_CAP", 100)
    }
    pub fn publish_burst(&self) -> i64 {
        self.number("PUBLISH_BURST_PER_MINUTE", 10)
    }
    pub fn gallery_max_visible(&self) -> i64 {
        self.number("GALLERY_MAX_VISIBLE", 200)
    }

    pub fn supabase_url(&self) -> Option<&str> {
        self.get("SUPABASE_URL")
    }
    pub fn supabase_secret(&self) -> Option<&str> {
        self.get("SUPABASE_SECRET_KEY")
            .or_else(|| self.get("SUPABASE_SERVICE_ROLE_KEY"))
    }
    pub fn signing_secret(&self) -> Option<&str> {
        // A short secret is as good as none.
        self.get("GALLERY_SIGNING_SECRET").filter(|s| s.len() >= 16)
    }
    pub fn allowed_origin(&self) -> Option<&str> {
        self.get("ALLOWED_ORIGIN").map(|o| o.trim_end_matches('/'))
    }
    pub fn memory_store(&self) -> bool {
        self.get("DATA_STORE") == Some("memory") && !self.on_vercel()
    }

    /// Names of variables that are missing, never values.
    pub fn log_summary(&self) {
        let mut missing = Vec::new();
        if !self.memory_store() {
            if self.supabase_url().is_none() {
                missing.push("SUPABASE_URL");
            }
            if self.supabase_secret().is_none() {
                missing.push("SUPABASE_SECRET_KEY");
            }
        }
        if self.signing_secret().is_none() {
            missing.push("GALLERY_SIGNING_SECRET (16 characters or more)");
        }
        println!(
            "AI provider: {:?}. Missing variables: {}",
            self.provider(),
            if missing.is_empty() {
                "none".into()
            } else {
                missing.join(", ")
            }
        );
    }
}
