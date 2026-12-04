//! HMAC signatures, so the visitors' room only accepts text the server produced.
use hmac::{Hmac, Mac};
use serde::{Deserialize, Serialize};
use sha2::Sha256;
use std::time::{SystemTime, UNIX_EPOCH};

pub const TTL_SECONDS: u64 = 3600;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Signed {
    /// The exact JSON that was signed.
    pub data: String,
    pub expires: u64,
    pub signature: String,
}

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs())
}

fn mac(secret: &str, data: &str, expires: u64) -> Option<Hmac<Sha256>> {
    let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(secret.as_bytes()).ok()?;
    mac.update(format!("{expires}.{data}").as_bytes());
    Some(mac)
}

pub fn sign(secret: &str, data: String, at: u64) -> Option<Signed> {
    let expires = at + TTL_SECONDS;
    let bytes = mac(secret, &data, expires)?.finalize().into_bytes();
    let signature = bytes.iter().map(|b| format!("{b:02x}")).collect();
    Some(Signed {
        data,
        expires,
        signature,
    })
}

pub fn verify(secret: &str, signed: &Signed, at: u64) -> bool {
    let hex = signed.signature.as_bytes();
    if signed.expires < at || hex.len() != 64 || !hex.iter().all(u8::is_ascii_hexdigit) {
        return false;
    }
    let bytes: Vec<u8> = (0..32)
        .filter_map(|i| u8::from_str_radix(&signed.signature[2 * i..2 * i + 2], 16).ok())
        .collect();
    // verify_slice compares in constant time.
    mac(secret, &signed.data, signed.expires).is_some_and(|m| m.verify_slice(&bytes).is_ok())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn verifies_and_refuses_changes_expiry_and_other_secrets() {
        let s = sign("a-long-test-secret", "{\"a\":1}".into(), 1000).unwrap();
        assert!(verify("a-long-test-secret", &s, 1000 + TTL_SECONDS));
        assert!(!verify("a-long-test-secret", &s, 1001 + TTL_SECONDS));
        assert!(!verify("another-test-secret", &s, 1000));
        let changed = Signed {
            data: "{\"a\":2}".into(),
            ..s.clone()
        };
        assert!(!verify("a-long-test-secret", &changed, 1000));
        let longer = Signed {
            expires: s.expires + 10,
            ..s.clone()
        };
        assert!(!verify("a-long-test-secret", &longer, 1000));
        let odd = Signed {
            signature: "é".repeat(32),
            ..s
        };
        assert!(!verify("a-long-test-secret", &odd, 1000));
    }
}
