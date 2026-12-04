//! In-process store for tests and local demos (DATA_STORE=memory). Never used on Vercel, where
//! instances share no memory. Mirrors the SQL functions in supabase/migrations.
use super::{Flags, Item, Store, StoreError};
use async_trait::async_trait;
use std::collections::HashMap;
use std::sync::{Mutex, MutexGuard};

#[derive(Debug)]
pub struct State {
    pub flags: Flags,
    pub calls: i64,
    pub tokens: i64,
    pub bursts: HashMap<(String, i64), i64>,
    pub kept: HashMap<String, i64>,
    pub items: Vec<(String, Item, i64)>,
    /// Makes every operation fail, as a database outage would.
    pub down: bool,
}

#[derive(Debug)]
pub struct Memory(Mutex<State>);

impl Default for Memory {
    fn default() -> Self {
        let flags = Flags {
            ai_enabled: true,
            gallery_write_enabled: true,
            stats_write_enabled: true,
        };
        Memory(Mutex::new(State {
            flags,
            calls: 0,
            tokens: 0,
            bursts: HashMap::new(),
            kept: HashMap::new(),
            items: Vec::new(),
            down: false,
        }))
    }
}

impl Memory {
    pub fn state(&self) -> MutexGuard<'_, State> {
        self.0.lock().unwrap_or_else(|e| e.into_inner())
    }
    fn up(&self) -> Result<MutexGuard<'_, State>, StoreError> {
        let s = self.state();
        if s.down { Err(StoreError::Unavailable) } else { Ok(s) }
    }
}

#[async_trait]
impl Store for Memory {
    async fn flags(&self) -> Result<Flags, StoreError> {
        Ok(self.up()?.flags)
    }
    async fn ai_reserve(&self, call_cap: i64, token_cap: i64) -> Result<bool, StoreError> {
        let mut s = self.up()?;
        let ok = s.calls < call_cap && s.tokens < token_cap;
        if ok {
            s.calls += 1;
        }
        Ok(ok)
    }
    async fn ai_add_tokens(&self, tokens: i64) -> Result<(), StoreError> {
        self.up()?.tokens += tokens.max(0);
        Ok(())
    }
    async fn burst(&self, route: &str, limit: i64, window_seconds: i64) -> Result<bool, StoreError> {
        let mut s = self.up()?;
        let window = crate::sign::now() as i64 / window_seconds.max(1);
        let n = s.bursts.entry((route.to_string(), window)).or_insert(0);
        let ok = *n < limit;
        if ok {
            *n += 1;
        }
        Ok(ok)
    }
    async fn bump(&self, exhibit_id: &str) -> Result<i64, StoreError> {
        let mut s = self.up()?;
        let n = s.kept.entry(exhibit_id.to_string()).or_insert(0);
        *n += 1;
        Ok(*n)
    }
    async fn report(&self, id: &str) -> Result<Option<String>, StoreError> {
        let mut s = self.up()?;
        let Some(item) = s.items.iter_mut().find(|i| i.0 == id && i.2 < 3) else {
            return Ok(None);
        };
        item.2 += 1;
        Ok(Some(if item.2 >= 3 { "hidden" } else { "visible" }.to_string()))
    }
    async fn publish(&self, item: &Item, visible_cap: i64) -> Result<String, StoreError> {
        let mut s = self.up()?;
        if s.items.iter().filter(|i| i.2 < 3).count() as i64 >= visible_cap {
            return Err(StoreError::GalleryFull);
        }
        let id = format!("00000000-0000-4000-9000-{:012}", s.items.len() + 1);
        s.items.push((id.clone(), item.clone(), 0));
        Ok(id)
    }
}
