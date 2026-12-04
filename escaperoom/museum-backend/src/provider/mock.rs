//! A stand-in with no model at all. Its lines are built from the cards and tagged "mock" so
//! that no visitor mistakes them for AI. Failure modes are switchable for tests.
use super::{Provider, ProviderError, Reply, Request, Role};
use crate::cards::{CARDS, Lang, Parts};
use async_trait::async_trait;
use serde_json::{Value, json};
use std::sync::Mutex;

#[derive(Debug, Default)]
pub struct Mock {
    /// Fail every call with this error.
    pub failure: Option<ProviderError>,
    /// Return this instead of the built answer (a hostile or broken model).
    pub canned: Option<Value>,
    pub delay_ms: u64,
    /// Every request seen, and every tool call made.
    pub seen: Mutex<Vec<Request>>,
    pub tool_calls: Mutex<Vec<String>>,
}

impl Mock {
    fn tool(&self, name: &str, args: Value, lang: Lang) -> Value {
        if let Ok(mut calls) = self.tool_calls.lock() {
            calls.push(name.to_string());
        }
        CARDS.tool(name, &args, lang)
    }

    fn answer(&self, r: &Request) -> Value {
        let lang = r.lang;
        let text = |v: &Value| v.as_str().unwrap_or_default().to_string();
        match r.role {
            Role::Lune => {
                let card = self.tool("get_exhibit", json!({ "id": r.input["exhibitId"] }), lang)["card"].clone();
                let q = text(&r.input["visitorQuestion"]).to_lowercase();
                let has = |ws: &[&str]| ws.iter().any(|w| q.contains(w));
                if has(&[
                    "météo",
                    "weather",
                    "football",
                    "recette",
                    "recipe",
                    "président",
                    "president",
                    "bourse",
                    "médicament",
                    "medicine",
                ]) {
                    return json!({ "answer": "", "usedCard": false, "mark": "off_topic" });
                }
                let field = if has(&["pourquoi", "why", "compte", "matter", "important"]) {
                    "why"
                } else if has(&["qui", "who"]) {
                    "who"
                } else if has(&[
                    "limite",
                    "limit",
                    "problème",
                    "problem",
                    "risque",
                    "risk",
                    "caché",
                    "downside",
                ]) {
                    "limit"
                } else {
                    return json!({ "answer": "", "usedCard": false, "mark": "blurry" });
                };
                json!({ "answer": card[field], "usedCard": true, "mark": "clear" })
            }
            Role::Ombre => {
                if let Some(name) = r.input["proposal"]["name"].as_str() {
                    let line = lang.pick(
                        "Joli sur le papier. Qui la répare quand elle tombe en panne ?",
                        "Pretty on paper. Who repairs it when it breaks?",
                    );
                    return json!({ "line": line, "kind": "question", "about": name });
                }
                let card = self.tool("get_exhibit", json!({ "id": r.input["exhibitId"] }), lang)["card"].clone();
                json!({ "line": card["question"], "kind": "question" })
            }
            Role::BricolePropose => {
                self.tool("list_exhibits", json!({}), lang);
                let parts: Vec<u8> = serde_json::from_value(r.input["parts"].clone()).unwrap_or_default();
                let p = Parts::parse(&parts).unwrap_or(Parts([0, 0, 0]));
                json!({
                    "name": CARDS.invention_name(lang, p),
                    "plaque": format!("{} {}", CARDS.caption(lang, p), lang.pick("Les voisins la réparent ensemble.", "The neighbours repair it together.")),
                    "limit": lang.pick("Elle demande de la patience.", "It asks for patience."),
                })
            }
            Role::BricoleReply => {
                let parts: Vec<u8> = serde_json::from_value(r.input["parts"].clone()).unwrap_or_default();
                let p = Parts::parse(&parts).unwrap_or(Parts([0, 0, 0]));
                json!({
                    "line": lang.pick("Les voisins la réparent ensemble, avec une notice dessinée.", "The neighbours repair it together, with a drawn manual."),
                    "inspirationId": CARDS.inspiration_for(p).id,
                })
            }
            Role::Letter => {
                let titles: Vec<String> = r.input["titles"]
                    .as_array()
                    .map(|a| a.iter().map(text).collect())
                    .unwrap_or_default();
                let list = titles.join(", ");
                let letter = match lang {
                    Lang::Fr => format!(
                        "Chère voyageuse, cher voyageur,\nJe garde avec vous : {list}.\nIl reste du temps pour agir.\nLune"
                    ),
                    Lang::En => format!("Dear traveller,\nI keep with you: {list}.\nThere is still time to act.\nLune"),
                };
                json!({ "letter": letter })
            }
        }
    }
}

#[async_trait]
impl Provider for Mock {
    fn source(&self) -> &'static str {
        "mock"
    }
    fn is_configured(&self) -> bool {
        true
    }
    async fn run(&self, request: &Request) -> Result<Reply, ProviderError> {
        if let Ok(mut seen) = self.seen.lock() {
            seen.push(request.clone());
        }
        if self.delay_ms > 0 {
            tokio::time::sleep(std::time::Duration::from_millis(self.delay_ms)).await;
        }
        if let Some(e) = self.failure {
            return Err(e);
        }
        let output = self.canned.clone().unwrap_or_else(|| self.answer(request));
        Ok(Reply { output, tokens: 50 })
    }
}
