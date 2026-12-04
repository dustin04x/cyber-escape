//! The shared memory. Writes happen only here, after the guards, with the server key.
use crate::config::Config;
use async_trait::async_trait;
use std::sync::Arc;

pub mod memory;
pub mod supabase;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Flags {
    pub ai_enabled: bool,
    pub gallery_write_enabled: bool,
    pub stats_write_enabled: bool,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum StoreError {
    Unavailable,
    GalleryFull,
}

#[derive(Debug, Clone, serde::Serialize)]
pub struct Item {
    pub lang: crate::cards::Lang,
    pub name: String,
    pub plaque: String,
    pub limit_text: String,
    pub parts: [usize; 3],
    pub inspiration_id: String,
    pub origin: &'static str,
}

#[async_trait]
pub trait Store: Send + Sync {
    async fn flags(&self) -> Result<Flags, StoreError>;
    async fn ai_reserve(&self, call_cap: i64, token_cap: i64) -> Result<bool, StoreError>;
    async fn ai_add_tokens(&self, tokens: i64) -> Result<(), StoreError>;
    async fn burst(&self, route: &str, limit: i64, window_seconds: i64) -> Result<bool, StoreError>;
    async fn bump(&self, exhibit_id: &str) -> Result<i64, StoreError>;
    /// The new status, or None when the item is unknown, expired or already hidden.
    async fn report(&self, id: &str) -> Result<Option<String>, StoreError>;
    async fn publish(&self, item: &Item, visible_cap: i64) -> Result<String, StoreError>;
}

pub fn from_config(config: &Config) -> Option<Arc<dyn Store>> {
    if config.memory_store() {
        return Some(Arc::new(memory::Memory::default()));
    }
    match (config.supabase_url(), config.supabase_secret()) {
        (Some(url), Some(key)) => Some(Arc::new(supabase::Supabase::new(url, key))),
        _ => None,
    }
}
