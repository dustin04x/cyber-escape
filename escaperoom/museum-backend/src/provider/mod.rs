//! One interface for every model provider.
use crate::cards::Lang;
use crate::config::{Config, ProviderKind};
use async_trait::async_trait;
use serde_json::Value;
use std::sync::Arc;

pub mod foundry;
pub mod mock;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Role {
    Lune,
    Letter,
    Ombre,
    BricolePropose,
    BricoleReply,
}

impl Role {
    pub fn name(self) -> &'static str {
        match self {
            Role::Lune => "lune",
            Role::Letter => "letter",
            Role::Ombre => "ombre",
            Role::BricolePropose => "bricole",
            Role::BricoleReply => "bricole_reply",
        }
    }

    /// Fixed instructions from the repository. Visitor text never goes in here.
    pub fn instructions(self) -> &'static str {
        match self {
            Role::Lune | Role::Letter => include_str!("../../agents/lune.md"),
            Role::Ombre => include_str!("../../agents/ombre.md"),
            Role::BricolePropose | Role::BricoleReply => include_str!("../../agents/bricole.md"),
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ProviderError {
    Unconfigured,
    Timeout,
    RateLimited,
    Quota,
    Filtered,
    Unavailable,
    BadOutput,
}

impl ProviderError {
    pub fn code(self) -> &'static str {
        match self {
            ProviderError::Unconfigured => "unconfigured",
            ProviderError::Timeout => "timeout",
            ProviderError::RateLimited => "rate_limited",
            ProviderError::Quota => "quota",
            ProviderError::Filtered => "filtered",
            ProviderError::Unavailable => "unavailable",
            ProviderError::BadOutput => "bad_output",
        }
    }
}

#[derive(Debug, Clone)]
pub struct Request {
    pub role: Role,
    pub lang: Lang,
    /// Data for the model, visitor text and other agents' output included, always quoted JSON.
    pub input: Value,
}

#[derive(Debug, Clone)]
pub struct Reply {
    pub output: Value,
    pub tokens: i64,
}

#[async_trait]
pub trait Provider: Send + Sync {
    /// Shown to visitors as the origin of a line: "ai" or "mock".
    fn source(&self) -> &'static str;
    fn is_configured(&self) -> bool;
    async fn run(&self, request: &Request) -> Result<Reply, ProviderError>;
}

pub fn from_config(config: &Config) -> Option<Arc<dyn Provider>> {
    match config.provider() {
        ProviderKind::None => None,
        ProviderKind::Mock => Some(Arc::new(mock::Mock::default())),
        ProviderKind::Foundry => Some(Arc::new(foundry::Foundry::from_config(config))),
    }
}
