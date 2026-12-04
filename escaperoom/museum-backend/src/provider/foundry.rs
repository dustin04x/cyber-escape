//! Microsoft Foundry, Responses API on the project endpoint, agents defined in code.
//! Written from the public documentation and tested against a local stub only. It has never
//! called a live Foundry deployment.
use super::{Provider, ProviderError, Reply, Request};
use crate::cards::CARDS;
use crate::config::Config;
use async_trait::async_trait;
use serde_json::{Value, json};
use std::time::Duration;

const SCOPE: &str = "https://ai.azure.com/.default";
const MAX_TOOL_ROUNDS: usize = 3;

enum Credential {
    ApiKey(String),
    ServicePrincipal { token_url: String, id: String, secret: String },
}

pub struct Foundry {
    settings: Option<(String, String, Credential)>,
    max_output_tokens: i64,
    http: reqwest::Client,
}

/// Names of the variables still needed, never values.
pub fn missing(config: &Config) -> Vec<&'static str> {
    let mut missing: Vec<&str> = ["FOUNDRY_PROJECT_ENDPOINT", "FOUNDRY_MODEL_DEPLOYMENT"]
        .into_iter()
        .filter(|n| config.get(n).is_none())
        .collect();
    let principal = ["AZURE_TENANT_ID", "AZURE_CLIENT_ID", "AZURE_CLIENT_SECRET"];
    let absent: Vec<&str> = principal.into_iter().filter(|n| config.get(n).is_none()).collect();
    if config.get("FOUNDRY_API_KEY").is_none() && !absent.is_empty() {
        if absent.len() == principal.len() {
            missing.push("FOUNDRY_API_KEY")
        } else {
            missing.extend(absent)
        }
    }
    missing
}

/// HTTPS only, except a loopback stub in tests. The credential must never travel in clear.
fn safe_url(url: &str) -> bool {
    url.starts_with("https://") || url.starts_with("http://127.0.0.1:")
}

impl Foundry {
    pub fn from_config(config: &Config) -> Foundry {
        let credential = match (
            config.get("FOUNDRY_API_KEY"),
            config.get("AZURE_TENANT_ID"),
            config.get("AZURE_CLIENT_ID"),
            config.get("AZURE_CLIENT_SECRET"),
        ) {
            (Some(key), ..) => Some(Credential::ApiKey(key.into())),
            (None, Some(tenant), Some(id), Some(secret))
                if tenant.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.') =>
            {
                Some(Credential::ServicePrincipal {
                    token_url: format!("https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token"),
                    id: id.into(),
                    secret: secret.into(),
                })
            }
            _ => None,
        };
        let settings = match (
            config.get("FOUNDRY_PROJECT_ENDPOINT"),
            config.get("FOUNDRY_MODEL_DEPLOYMENT"),
            credential,
        ) {
            (Some(url), Some(model), Some(credential)) if safe_url(url) => {
                Some((url.trim_end_matches('/').to_string(), model.to_string(), credential))
            }
            _ => None,
        };
        if settings.is_none() {
            eprintln!(
                "AI is not configured. Missing variables: {}. Running on pre-written content.",
                missing(config).join(", ")
            );
        }
        let http = reqwest::Client::builder()
            .timeout(Duration::from_millis(config.timeout_ms()))
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .unwrap_or_default();
        Foundry {
            settings,
            max_output_tokens: config.max_output_tokens(),
            http,
        }
    }

    async fn send(&self, request: reqwest::RequestBuilder) -> Result<Value, ProviderError> {
        let response = request.send().await.map_err(|e| {
            if e.is_timeout() {
                ProviderError::Timeout
            } else {
                ProviderError::Unavailable
            }
        })?;
        let status = response.status().as_u16();
        let body = response.text().await.map_err(|_| ProviderError::Unavailable)?;
        if (200..300).contains(&status) {
            return serde_json::from_str(&body).map_err(|_| ProviderError::BadOutput);
        }
        let lower = body.to_lowercase();
        Err(match status {
            429 => ProviderError::RateLimited,
            403 if lower.contains("quota") => ProviderError::Quota,
            400 if ["content_filter", "content_policy", "responsibleai", "jailbreak"]
                .iter()
                .any(|k| lower.contains(k)) =>
            {
                ProviderError::Filtered
            }
            401 | 403 | 404 => ProviderError::Unconfigured,
            _ => ProviderError::Unavailable,
        })
    }

    async fn authorise(
        &self,
        request: reqwest::RequestBuilder,
        credential: &Credential,
    ) -> Result<reqwest::RequestBuilder, ProviderError> {
        Ok(match credential {
            Credential::ApiKey(key) => request.header("api-key", key),
            Credential::ServicePrincipal { token_url, id, secret } => {
                let form = [
                    ("grant_type", "client_credentials"),
                    ("client_id", id),
                    ("client_secret", secret),
                    ("scope", SCOPE),
                ];
                let token = self.send(self.http.post(token_url).form(&form)).await?;
                request.bearer_auth(token["access_token"].as_str().ok_or(ProviderError::Unconfigured)?)
            }
        })
    }
}

fn tools() -> Value {
    json!([
        {
            "type": "function", "name": "get_exhibit", "description": "Read one exhibit card.",
            "parameters": { "type": "object", "properties": { "id": { "type": "string" } }, "required": ["id"], "additionalProperties": false }
        },
        {
            "type": "function", "name": "list_exhibits", "description": "List the exhibits with their ids.",
            "parameters": { "type": "object", "properties": {}, "required": [], "additionalProperties": false }
        }
    ])
}

/// The model's text must be one JSON object, possibly inside a code fence.
fn parse_object(text: &str) -> Result<Value, ProviderError> {
    let (start, end) = (text.find('{'), text.rfind('}'));
    let (Some(start), Some(end)) = (start, end) else {
        return Err(ProviderError::BadOutput);
    };
    text.get(start..=end)
        .and_then(|s| serde_json::from_str(s).ok())
        .ok_or(ProviderError::BadOutput)
}

#[async_trait]
impl Provider for Foundry {
    fn source(&self) -> &'static str {
        "ai"
    }
    fn is_configured(&self) -> bool {
        self.settings.is_some()
    }

    async fn run(&self, request: &Request) -> Result<Reply, ProviderError> {
        let (endpoint, model, credential) = self.settings.as_ref().ok_or(ProviderError::Unconfigured)?;
        let mut input = vec![json!({ "role": "user", "content": request.input.to_string() })];
        let mut tokens = 0;
        for round in 0..=MAX_TOOL_ROUNDS {
            let body = json!({
                "model": model,
                "instructions": request.role.instructions(),
                "input": input,
                "tools": tools(),
                "max_output_tokens": self.max_output_tokens,
                // Nothing is kept on the service side by this request.
                "store": false,
            });
            let post = self.http.post(format!("{endpoint}/openai/v1/responses")).json(&body);
            let response = self.send(self.authorise(post, credential).await?).await?;
            tokens += response["usage"]["total_tokens"].as_i64().unwrap_or(0);
            if response["incomplete_details"]["reason"] == "content_filter" {
                return Err(ProviderError::Filtered);
            }
            if response["status"] != "completed" {
                return Err(ProviderError::BadOutput);
            }
            let items = response["output"].as_array().ok_or(ProviderError::BadOutput)?;
            let calls: Vec<&Value> = items.iter().filter(|i| i["type"] == "function_call").collect();
            if calls.is_empty() {
                let content = items
                    .iter()
                    .filter(|i| i["type"] == "message")
                    .filter_map(|i| i["content"].as_array())
                    .flatten();
                let mut text = String::new();
                for part in content {
                    if part["type"] == "refusal" {
                        return Err(ProviderError::Filtered);
                    }
                    text.push_str(part["text"].as_str().unwrap_or_default());
                }
                return Ok(Reply {
                    output: parse_object(&text)?,
                    tokens,
                });
            }
            if round == MAX_TOOL_ROUNDS {
                break;
            }
            for call in calls {
                let args = call["arguments"]
                    .as_str()
                    .and_then(|a| serde_json::from_str(a).ok())
                    .unwrap_or(Value::Null);
                let result = CARDS.tool(call["name"].as_str().unwrap_or_default(), &args, request.lang);
                input.push(json!({ "type": "function_call", "call_id": call["call_id"], "name": call["name"], "arguments": call["arguments"] }));
                input.push(json!({ "type": "function_call_output", "call_id": call["call_id"], "output": result.to_string() }));
            }
        }
        Err(ProviderError::BadOutput)
    }
}
