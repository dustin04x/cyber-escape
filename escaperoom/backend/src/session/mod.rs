use chrono::{DateTime, Duration, Utc};
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SessionStatus {
    Active,
    Completed,
    Abandoned,
    Expired,
}

#[derive(Debug, Clone)]
#[allow(dead_code)]
pub struct Session {
    pub id: Uuid,
    pub mission_id: Uuid,
    pub status: SessionStatus,
    pub started_at: DateTime<Utc>,
    pub last_seen_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub token_hash: [u8; 32],
    pub ip_hash: Option<[u8; 32]>,
}

impl Session {
    pub fn new(mission_id: Uuid, token_hash: [u8; 32], now: DateTime<Utc>) -> Self {
        Self {
            id: Uuid::new_v4(),
            mission_id,
            status: SessionStatus::Active,
            started_at: now,
            last_seen_at: now,
            completed_at: None,
            token_hash,
            ip_hash: None,
        }
    }

    pub fn is_expired(
        &self,
        now: DateTime<Utc>,
        idle_ttl_seconds: i64,
        absolute_ttl_seconds: i64,
    ) -> bool {
        if self.status != SessionStatus::Active {
            return self.status == SessionStatus::Expired;
        }
        let idle_deadline = self.last_seen_at + Duration::seconds(idle_ttl_seconds);
        let absolute_deadline = self.started_at + Duration::seconds(absolute_ttl_seconds);
        now > idle_deadline || now > absolute_deadline
    }

    pub fn revoke(&mut self, now: DateTime<Utc>) {
        self.status = SessionStatus::Expired;
        self.last_seen_at = now;
    }

    pub fn touch(&mut self, now: DateTime<Utc>) {
        self.last_seen_at = now;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn new_session_is_active() {
        let session = Session::new(Uuid::new_v4(), [0u8; 32], Utc::now());
        assert_eq!(session.status, SessionStatus::Active);
    }

    #[test]
    fn idle_expiry() {
        let now = Utc::now();
        let mut session = Session::new(Uuid::new_v4(), [0u8; 32], now);
        session.last_seen_at = now - Duration::seconds(7201);
        assert!(session.is_expired(now, 7200, 43200));
    }

    #[test]
    fn revoke_marks_expired() {
        let now = Utc::now();
        let mut session = Session::new(Uuid::new_v4(), [0u8; 32], now);
        session.revoke(now);
        assert_eq!(session.status, SessionStatus::Expired);
        assert!(session.is_expired(now, 7200, 43200));
    }
}

pub mod token;

pub mod service;
