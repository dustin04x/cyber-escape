//! The orchestrator: consent is the client's, everything else is checked here. Every step that
//! fails falls back to a pre-written line, so a request never ends without content.
use crate::cards::{CARDS, Card, Lang, Parts};
use crate::guard::{self, Allow};
use crate::provider::{ProviderError, Request, Role};
use crate::routes::AppState;
use serde::Serialize;
use serde_json::{Value, json};
use std::time::{Duration, Instant};

pub const TOTAL_TIMEOUT: Duration = Duration::from_secs(15);

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Line {
    pub text: String,
    /// "ai", "mock" or "prewritten".
    pub source: &'static str,
    /// "clear", "imagined", "blurry" or "refusal".
    pub mark: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_label: Option<String>,
    /// Why the line is pre-written: a provider error code, "resting" or "rejected".
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<&'static str>,
}

impl Line {
    fn prewritten(text: impl Into<String>, card: Option<(&Card, Lang)>, reason: &'static str) -> Line {
        let mut line = Line {
            text: text.into(),
            source: "prewritten",
            mark: "imagined",
            source_label: None,
            reason: Some(reason),
        };
        if let Some((card, lang)) = card {
            line.mark_from(card, lang);
        }
        line
    }
    fn mark_from(&mut self, card: &Card, lang: Lang) {
        if card.is_real() {
            self.mark = "clear";
            self.source_label = card.text(lang).sources.first().cloned();
        } else {
            self.mark = "imagined";
            self.source_label = None;
        }
    }
}

fn fuzzy(lang: Lang) -> &'static str {
    lang.pick(
        "Je ne m'en souviens pas. Ce n'est pas dans mes notes, donc je ne le dis pas.",
        "I do not remember that. It is not in my notes, so I will not say it.",
    )
}

fn refusal(lang: Lang) -> &'static str {
    lang.pick(
        "Je ne réponds qu'aux questions sur ce musée. Essayez : pourquoi cela compte, ou qui l'a fait.",
        "I only answer questions about this museum. Try: why it matters, or who did it.",
    )
}

impl AppState {
    /// One provider call behind the kill switches, the burst limit and the durable budget.
    /// Fails closed: without a reachable store there is no call.
    pub async fn call(
        &self,
        role: Role,
        lang: Lang,
        input: Value,
        deadline: Instant,
    ) -> Result<(Value, &'static str), &'static str> {
        let started = Instant::now();
        let result = self.guarded_call(role, lang, input, deadline).await;
        // Role, outcome, duration and tokens only. Never visitor or model text.
        let (outcome, tokens) = match &result {
            Ok((_, _, t)) => ("ok", *t),
            Err(code) => (*code, 0),
        };
        eprintln!(
            "agent role={} outcome={outcome} ms={} tokens={tokens}",
            role.name(),
            started.elapsed().as_millis()
        );
        result.map(|(v, s, _)| (v, s))
    }

    async fn guarded_call(
        &self,
        role: Role,
        lang: Lang,
        input: Value,
        deadline: Instant,
    ) -> Result<(Value, &'static str, i64), &'static str> {
        let provider = self.provider.as_ref().filter(|p| p.is_configured()).ok_or("resting")?;
        let store = self.store.as_ref().ok_or("resting")?;
        if self.config.kill_switch() || !store.flags().await.map_err(|_| "resting")?.ai_enabled {
            return Err("resting");
        }
        if !store.burst("ai", self.config.ai_burst(), 60).await.map_err(|_| "resting")? {
            return Err("rate_limited");
        }
        if !store
            .ai_reserve(self.config.daily_call_cap(), self.config.daily_token_cap())
            .await
            .map_err(|_| "resting")?
        {
            return Err("quota");
        }
        let limit = Duration::from_millis(self.config.timeout_ms()).min(deadline.saturating_duration_since(Instant::now()));
        let request = Request { role, lang, input };
        let reply = tokio::time::timeout(limit, provider.run(&request))
            .await
            .map_err(|_| ProviderError::Timeout.code())?
            .map_err(ProviderError::code)?;
        if store.ai_add_tokens(reply.tokens).await.is_err() {
            eprintln!("store: tokens could not be recorded");
        }
        Ok((reply.output, provider.source(), reply.tokens))
    }

    /// Ask Lune. `question` has already passed the input guard.
    pub async fn ask(&self, card: &Card, lang: Lang, question: &str) -> Line {
        let input = json!({ "exhibitId": card.id, "visitorQuestion": question, "language": lang });
        let (output, source) = match self.call(Role::Lune, lang, input, Instant::now() + TOTAL_TIMEOUT).await {
            Ok(ok) => ok,
            Err(code) => return Line::prewritten(card.text(lang).why.clone(), Some((card, lang)), code),
        };
        let line = |text: &str, mark| Line {
            text: text.into(),
            source,
            mark,
            source_label: None,
            reason: None,
        };
        let (answer, used, mark) = (
            output["answer"].as_str(),
            output["usedCard"].as_bool(),
            output["mark"].as_str(),
        );
        match (answer, used, mark) {
            (_, _, Some("off_topic")) => line(refusal(lang), "refusal"),
            (_, Some(false), _) | (_, _, Some("blurry")) => line(fuzzy(lang), "blurry"),
            (Some(answer), Some(true), Some(_)) => {
                // Fiction may improvise, but never link, name real people or add markup.
                match guard::line(answer, 400, &Allow::card(card, lang)) {
                    Ok(()) => {
                        let mut l = line(answer.trim(), "clear");
                        l.mark_from(card, lang);
                        l
                    }
                    Err(_) => Line::prewritten(fuzzy(lang), None, "rejected").with_mark("blurry"),
                }
            }
            _ => Line::prewritten(card.text(lang).why.clone(), Some((card, lang)), "bad_output"),
        }
    }

    /// "Défier l'Ombre": one hard question built from the limit.
    pub async fn challenge(&self, card: &Card, lang: Lang) -> Line {
        let t = card.text(lang);
        let fallback = |code| Line::prewritten(t.question.clone(), Some((card, lang)), code);
        let input = json!({ "exhibitId": card.id, "kind": card.kind, "title": t.title, "limit": t.limit, "language": lang });
        match self.call(Role::Ombre, lang, input, Instant::now() + TOTAL_TIMEOUT).await {
            Err(code) => fallback(code),
            Ok((output, source)) => {
                let Some(text) = output["line"].as_str() else {
                    return fallback("bad_output");
                };
                let allow = if card.is_real() {
                    Allow::limit(card, lang)
                } else {
                    Allow::card(card, lang)
                };
                if guard::line(text, 240, &allow).is_err() {
                    return fallback("rejected");
                }
                let mut line = Line {
                    text: text.trim().into(),
                    source,
                    mark: "imagined",
                    source_label: None,
                    reason: None,
                };
                line.mark_from(card, lang);
                line
            }
        }
    }

    pub async fn letter(&self, lang: Lang, kept: &[&Card], parts: Option<Parts>) -> Line {
        let titles: Vec<&str> = kept.iter().map(|c| c.text(lang).title.as_str()).collect();
        let invention = parts.map(|p| CARDS.invention_name(lang, p));
        let fallback = |code| Line::prewritten(template_letter(lang, &titles, invention.as_deref()), None, code);
        let input = json!({ "titles": titles, "invention": invention, "language": lang });
        match self.call(Role::Letter, lang, input, Instant::now() + TOTAL_TIMEOUT).await {
            Err(code) => fallback(code),
            Ok((output, source)) => {
                let Some(text) = output["letter"].as_str() else {
                    return fallback("bad_output");
                };
                let mut allow = Allow::cards(kept.iter().copied(), lang);
                if let Some(name) = &invention {
                    allow.add(name);
                }
                // It must not name an exhibit that was not kept.
                let unkept = CARDS
                    .exhibits
                    .iter()
                    .any(|c| !titles.contains(&c.text(lang).title.as_str()) && text.contains(&c.text(lang).title));
                if unkept || guard::line(text, 600, &allow).is_err() {
                    return fallback("rejected");
                }
                Line {
                    text: text.trim().into(),
                    source,
                    mark: "imagined",
                    source_label: None,
                    reason: None,
                }
            }
        }
    }
}

impl Line {
    fn with_mark(mut self, mark: &'static str) -> Line {
        self.mark = mark;
        self
    }
}

fn template_letter(lang: Lang, titles: &[&str], invention: Option<&str>) -> String {
    let (n, list) = (titles.len(), titles.join(", "));
    let invented = invention.map_or(String::new(), |name| match lang {
        Lang::Fr => format!("Votre invention, {name}, est exposée dans la salle de 2046.\n"),
        Lang::En => format!("Your invention, {name}, is on display in the 2046 room.\n"),
    });
    match lang {
        Lang::Fr => format!(
            "Chère voyageuse, cher voyageur,\nVous avez gardé {n} souvenir(s) : {list}.\n{invented}Il reste du temps pour que tout cela devienne vrai.\nLune"
        ),
        Lang::En => format!(
            "Dear traveller,\nYou kept {n} memory(ies): {list}.\n{invented}There is still time to make all of this true.\nLune"
        ),
    }
}

#[derive(Debug, Clone, Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Plaque {
    pub name: String,
    pub plaque: String,
    pub limit: String,
    pub inspiration_id: String,
    pub parts: [usize; 3],
    pub lang: Lang,
    /// "agents" when a provider wrote the plaque, "assembly" otherwise.
    pub origin: String,
}

impl Plaque {
    /// The invention without any provider: assembled name and pre-written text.
    pub fn assembly(lang: Lang, parts: Parts) -> Plaque {
        Plaque {
            name: CARDS.invention_name(lang, parts),
            plaque: CARDS.caption(lang, parts),
            limit: lang
                .pick("Elle n'existe encore que sur le papier.", "It only exists on paper so far.")
                .into(),
            inspiration_id: CARDS.inspiration_for(parts).id.clone(),
            parts: parts.0,
            lang,
            origin: "assembly".into(),
        }
    }

    /// The Gardienne's checks for text that visitors may see in the room.
    pub fn check(&self) -> Result<(), guard::Rejected> {
        let allow = Allow::invention();
        guard::line(&self.name, 60, &allow)?;
        guard::line(&self.plaque, 280, &allow)?;
        guard::line(&self.limit, 160, &allow)?;
        let real = CARDS.get(&self.inspiration_id).is_some_and(Card::is_real);
        if real { Ok(()) } else { Err(guard::Rejected::Name) }
    }
}

#[derive(Debug, Serialize)]
pub struct Turn {
    pub who: &'static str,
    #[serde(flatten)]
    pub line: Line,
}

#[derive(Debug, Serialize)]
pub struct Dispute {
    pub turns: Vec<Turn>,
    pub plaque: Plaque,
}

impl AppState {
    /// Bricole proposes, the Ombre objects, Bricole answers, the Gardienne checks.
    pub async fn dispute(&self, lang: Lang, parts: Parts, word: Option<&str>) -> Dispute {
        let deadline = Instant::now() + TOTAL_TIMEOUT;
        let mut plaque = Plaque::assembly(lang, parts);
        let name_parts = [parts.0[0], parts.0[1], parts.0[2]];
        // The word is a theme for the model only. Output that repeats it is dropped, so that it is
        // never stored if the plaque is published.
        let echoes = |s: &str| word.is_some_and(|w| s.to_lowercase().contains(&w.to_lowercase()));
        let said = |text: String, source| Line {
            text,
            source,
            mark: "imagined",
            source_label: None,
            reason: None,
        };

        let input = json!({ "parts": name_parts, "assemblyName": plaque.name, "themeWord": word, "language": lang });
        let first = match self.call(Role::BricolePropose, lang, input, deadline).await {
            Err(code) => Err(code),
            Ok((o, source)) => match (o["name"].as_str(), o["plaque"].as_str(), o["limit"].as_str()) {
                (Some(n), Some(p), Some(l)) => {
                    let proposed = Plaque {
                        name: n.trim().into(),
                        plaque: p.trim().into(),
                        limit: l.trim().into(),
                        origin: "agents".into(),
                        ..plaque.clone()
                    };
                    if proposed.check().is_err() || [n, p, l].iter().any(|s| echoes(s)) {
                        Err("rejected")
                    } else {
                        Ok((proposed, source))
                    }
                }
                _ => Err("bad_output"),
            },
        };
        let proposal = match first {
            Ok((proposed, source)) => {
                plaque = proposed;
                said(format!("{}. {}", plaque.name, plaque.plaque), source)
            }
            Err(code) => Line::prewritten(format!("{}. {}", plaque.name, plaque.plaque), None, code),
        };

        // The Ombre sees only Bricole's output, as data.
        let input = json!({ "proposal": { "name": plaque.name, "plaque": plaque.plaque }, "language": lang });
        let objection = match self.call(Role::Ombre, lang, input, deadline).await {
            Ok((o, source)) => match o["line"].as_str() {
                Some(t) if guard::line(t, 240, &Allow::invention()).is_ok() && !echoes(t) => said(t.trim().into(), source),
                _ => Line::prewritten(prewritten_objection(lang, parts), None, "rejected"),
            },
            Err(code) => Line::prewritten(prewritten_objection(lang, parts), None, code),
        };

        let input = json!({ "parts": name_parts, "name": plaque.name, "objection": objection.text, "language": lang });
        let reply = self
            .call(Role::BricoleReply, lang, input, deadline)
            .await
            .and_then(|(o, source)| {
                let line = o["line"].as_str().ok_or("bad_output")?;
                let id = o["inspirationId"].as_str().ok_or("bad_output")?;
                let real = CARDS.get(id).is_some_and(Card::is_real);
                if !real || guard::line(line, 240, &Allow::invention()).is_err() || echoes(line) {
                    return Err("rejected");
                }
                Ok((said(line.trim().into(), source), id.to_string()))
            });
        let answer = match reply {
            Ok((line, id)) => {
                plaque.inspiration_id = id;
                line
            }
            Err(code) => {
                let title = &CARDS.inspiration_for(parts).text(lang).title;
                let text = match lang {
                    Lang::Fr => format!("Je note l'objection. L'idée vient de : {title}."),
                    Lang::En => format!("Objection noted. The idea comes from: {title}."),
                };
                Line::prewritten(text, None, code)
            }
        };

        let turns = vec![
            Turn {
                who: "bricole",
                line: proposal,
            },
            Turn {
                who: "ombre",
                line: objection,
            },
            Turn {
                who: "bricole",
                line: answer,
            },
        ];
        Dispute { turns, plaque }
    }
}

fn prewritten_objection(lang: Lang, Parts([_, _, need]): Parts) -> &'static str {
    match need {
        0 => lang.pick(
            "Et quand il pleut déjà, qu'arrose-t-elle ?",
            "And when it is already raining, what does it water?",
        ),
        1 => lang.pick(
            "Et si personne n'est là pour la lumière ?",
            "And if nobody is there for the light?",
        ),
        _ => lang.pick(
            "Et qui répare la machine à réparer ?",
            "And who repairs the repairing machine?",
        ),
    }
}
