use crate::persistence::SessionRepository;
use crate::session::token::{generate_session_token, hash_session_token};
use crate::session::Session;
use chrono::Utc;
use uuid::Uuid;

#[derive(Debug)]
pub enum SessionServiceError {
    InvalidToken,
    Expired,
    Store(crate::persistence::StoreError),
}

pub struct SessionService<R> {
    repo: R,
    idle_ttl_seconds: i64,
    absolute_ttl_seconds: i64,
}

impl<R> SessionService<R>
where
    R: SessionRepository,
{
    pub fn new(repo: R, idle_ttl_seconds: i64, absolute_ttl_seconds: i64) -> Self {
        Self {
            repo,
            idle_ttl_seconds,
            absolute_ttl_seconds,
        }
    }

    pub async fn create_session(
        &self,
        mission_id: Uuid,
    ) -> Result<(String, Session), SessionServiceError> {
        let token = generate_session_token();
        let token_hash = hash_session_token(&token);
        let session = Session::new(mission_id, token_hash, Utc::now());
        self.repo
            .insert_session(&session)
            .await
            .map_err(SessionServiceError::Store)?;
        Ok((token, session))
    }

    pub async fn resolve_session(&self, token: &str) -> Result<Session, SessionServiceError> {
        let token_hash = hash_session_token(token);
        let mut session = self
            .repo
            .find_by_token_hash(&token_hash)
            .await
            .map_err(SessionServiceError::Store)?
            .ok_or(SessionServiceError::InvalidToken)?;
        if !crate::session::token::verify_session_token(token, &session.token_hash) {
            return Err(SessionServiceError::InvalidToken);
        }

        let now = Utc::now();
        if session.is_expired(now, self.idle_ttl_seconds, self.absolute_ttl_seconds) {
            return Err(SessionServiceError::Expired);
        }
        session.touch(now);
        self.repo
            .update_last_seen(session.id, now)
            .await
            .map_err(SessionServiceError::Store)?;
        Ok(session)
    }

    pub async fn revoke_session(&self, token: &str) -> Result<(), SessionServiceError> {
        let token_hash = hash_session_token(token);
        let session = self
            .repo
            .find_by_token_hash(&token_hash)
            .await
            .map_err(SessionServiceError::Store)?
            .ok_or(SessionServiceError::InvalidToken)?;
        self.repo
            .revoke_session(session.id, Utc::now())
            .await
            .map_err(SessionServiceError::Store)?;
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::persistence::InMemorySessionRepository;

    #[tokio::test]
    async fn create_and_resolve_session() {
        let repo = InMemorySessionRepository::new();
        let service = SessionService::new(repo, 7200, 43200);
        let mission_id = Uuid::new_v4();
        let (token, created) = service.create_session(mission_id).await.unwrap();
        let resolved = service.resolve_session(&token).await.unwrap();
        assert_eq!(resolved.id, created.id);
    }

    #[tokio::test]
    async fn invalid_token_is_rejected() {
        let repo = InMemorySessionRepository::new();
        let service = SessionService::new(repo, 7200, 43200);
        assert!(matches!(
            service.resolve_session("not-a-token").await,
            Err(SessionServiceError::InvalidToken)
        ));
    }

    #[tokio::test]
    async fn revoked_session_cannot_resolve() {
        let repo = InMemorySessionRepository::new();
        let service = SessionService::new(repo, 7200, 43200);
        let mission_id = Uuid::new_v4();
        let (token, _) = service.create_session(mission_id).await.unwrap();
        service.revoke_session(&token).await.unwrap();
        assert!(matches!(
            service.resolve_session(&token).await,
            Err(SessionServiceError::Expired)
        ));
    }
}
