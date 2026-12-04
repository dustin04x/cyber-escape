use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use rand::RngCore;
use sha2::{Digest, Sha256};

pub fn generate_session_token() -> String {
    let mut bytes = [0u8; 32];
    rand::thread_rng().fill_bytes(&mut bytes);
    URL_SAFE_NO_PAD.encode(bytes)
}

pub fn hash_session_token(token: &str) -> [u8; 32] {
    let mut hasher = Sha256::new();
    hasher.update(token.as_bytes());
    hasher.finalize().into()
}

use subtle::ConstantTimeEq;

pub fn verify_session_token(token: &str, expected_hash: &[u8; 32]) -> bool {
    hash_session_token(token).ct_eq(expected_hash).into()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn token_has_expected_length() {
        let token = generate_session_token();
        assert!(token.len() >= 43);
    }

    #[test]
    fn hash_is_deterministic() {
        let token = "test-token";
        assert_eq!(hash_session_token(token), hash_session_token(token));
    }

    #[test]
    fn verify_accepts_matching_token() {
        let token = generate_session_token();
        let hash = hash_session_token(&token);
        assert!(verify_session_token(&token, &hash));
    }

    #[test]
    fn verify_rejects_wrong_token() {
        let token = generate_session_token();
        let hash = hash_session_token(&token);
        assert!(!verify_session_token("wrong", &hash));
    }
}
