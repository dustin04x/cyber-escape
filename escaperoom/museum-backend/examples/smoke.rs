//! One small live call per role. Run by the owner with the Foundry variables set:
//!   cargo run --example smoke
//! It refuses to run without them. It was never run against a live service by its author.
use nuit_backend::cards::Lang;
use nuit_backend::config::Config;
use nuit_backend::provider::foundry::{Foundry, missing};
use nuit_backend::provider::{Provider, Request, Role};
use serde_json::json;

#[tokio::main]
async fn main() -> std::process::ExitCode {
    let config = Config::from_env();
    let foundry = Foundry::from_config(&config);
    if !foundry.is_configured() {
        eprintln!("Not run. Missing or invalid: {}", missing(&config).join(", "));
        return std::process::ExitCode::from(2);
    }
    let requests = [
        (
            Role::Lune,
            json!({ "exhibitId": "dart", "visitorQuestion": "Why does it matter?", "language": "en" }),
        ),
        (Role::Ombre, json!({ "exhibitId": "dart", "language": "en" })),
        (Role::BricolePropose, json!({ "parts": [0, 0, 0], "language": "en" })),
    ];
    let mut failed = false;
    for (role, input) in requests {
        match foundry
            .run(&Request {
                role,
                lang: Lang::En,
                input,
            })
            .await
        {
            Ok(reply) => println!("{}: ok, {} tokens\n{}", role.name(), reply.tokens, reply.output),
            Err(e) => {
                println!("{}: {}", role.name(), e.code());
                failed = true;
            }
        }
    }
    if failed {
        std::process::ExitCode::FAILURE
    } else {
        std::process::ExitCode::SUCCESS
    }
}
