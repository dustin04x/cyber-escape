//! The exhibit cards, generated from the web content (data/cards.json). The agents read these
//! and nothing else.
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use std::sync::LazyLock;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Lang {
    Fr,
    En,
}

impl Lang {
    pub fn pick<'a>(self, fr: &'a str, en: &'a str) -> &'a str {
        match self {
            Lang::Fr => fr,
            Lang::En => en,
        }
    }
}

#[derive(Debug, Deserialize, Serialize)]
pub struct CardText {
    pub title: String,
    pub plaque: String,
    pub limit: String,
    pub why: String,
    pub who: String,
    pub question: String,
    pub sources: Vec<String>,
}

#[derive(Debug, Deserialize)]
pub struct Card {
    pub id: String,
    pub year: u32,
    pub kind: String,
    pub fr: CardText,
    pub en: CardText,
}

impl Card {
    pub fn text(&self, lang: Lang) -> &CardText {
        match lang {
            Lang::Fr => &self.fr,
            Lang::En => &self.en,
        }
    }
    pub fn is_real(&self) -> bool {
        self.kind == "real"
    }
}

#[derive(Debug, Deserialize)]
pub struct Word {
    pub fr: String,
    pub en: String,
}

#[derive(Debug, Deserialize)]
pub struct Atelier {
    pub materials: Vec<Word>,
    pub gestures: Vec<Word>,
    pub needs: Vec<Word>,
    pub captions: Vec<Word>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Cards {
    pub exhibits: Vec<Card>,
    pub atelier: Atelier,
    pub fallback_inspiration: Vec<String>,
}

/// Indexes of material, gesture and need. Only built through `parts`, so indexing is safe.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Parts(pub [usize; 3]);

impl Parts {
    pub fn parse(v: &[u8]) -> Option<Parts> {
        match v {
            [a, b, c] if *a < 3 && *b < 3 && *c < 3 => Some(Parts([*a as usize, *b as usize, *c as usize])),
            _ => None,
        }
    }
}

pub static CARDS: LazyLock<Cards> = LazyLock::new(|| {
    // Embedded at build time and checked by the tests, so a failure here cannot reach a release.
    serde_json::from_str(include_str!("../data/cards.json")).expect("data/cards.json is valid")
});

impl Cards {
    pub fn get(&self, id: &str) -> Option<&Card> {
        self.exhibits.iter().find(|c| c.id == id)
    }

    fn word(list: &[Word], i: usize, lang: Lang) -> &str {
        list.get(i).map_or("", |w| lang.pick(&w.fr, &w.en))
    }

    pub fn invention_name(&self, lang: Lang, Parts([m, g, n]): Parts) -> String {
        let a = &self.atelier;
        let (m, g, n) = (
            Self::word(&a.materials, m, lang),
            Self::word(&a.gestures, g, lang),
            Self::word(&a.needs, n, lang),
        );
        match lang {
            Lang::Fr => format!("Machine à {g} en {m} pour {n}"),
            Lang::En => format!("{m} {g} machine for {n}"),
        }
    }

    pub fn caption(&self, lang: Lang, Parts([_, _, n]): Parts) -> String {
        Self::word(&self.atelier.captions, n, lang).to_string()
    }

    pub fn inspiration_for(&self, Parts([_, _, n]): Parts) -> &Card {
        let id = self.fallback_inspiration.get(n).map(String::as_str).unwrap_or("paris");
        self.get(id).unwrap_or(&self.exhibits[0])
    }

    /// The only two tools an agent has. Both read local content.
    pub fn tool(&self, name: &str, args: &Value, lang: Lang) -> Value {
        match name {
            "get_exhibit" => match args.get("id").and_then(Value::as_str).and_then(|id| self.get(id)) {
                Some(c) => json!({ "id": c.id, "year": c.year, "kind": c.kind, "card": c.text(lang) }),
                None => json!({ "error": "unknown exhibit" }),
            },
            "list_exhibits" => Value::Array(
                self.exhibits
                    .iter()
                    .map(|c| json!({ "id": c.id, "year": c.year, "kind": c.kind, "title": c.text(lang).title }))
                    .collect(),
            ),
            _ => json!({ "error": "unknown tool" }),
        }
    }
}
