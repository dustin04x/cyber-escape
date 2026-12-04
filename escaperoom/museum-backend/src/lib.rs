//! The museum API: agents on a provider interface, guards, and the shared memory.
//! Rule that shapes everything: when anything fails, the visitor gets pre-written content.
pub mod agents;
pub mod cards;
pub mod config;
pub mod guard;
pub mod provider;
pub mod routes;
pub mod sign;
pub mod store;

use std::sync::Arc;

pub use routes::{AppState, router};

/// The router wired from configuration.
pub fn app(config: config::Config) -> axum::Router {
    let provider = provider::from_config(&config);
    let store = store::from_config(&config);
    router(Arc::new(AppState::new(config, provider, store)))
}
