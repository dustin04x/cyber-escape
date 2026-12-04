#[cfg(feature = "database")]
use crate::persistence::{
    DebriefPuzzle, DebriefRecord, HintOutcome, MissionRecord, ProgressRecord, ProgressView,
    PuzzleRecord, StoreError, SubmitOutcome,
};
#[cfg(feature = "database")]
use crate::session::Session;
#[cfg(feature = "database")]
use crate::session::SessionStatus;
#[cfg(feature = "database")]
use async_trait::async_trait;
#[cfg(feature = "database")]
use chrono::{DateTime, Utc};
#[cfg(feature = "database")]
use sqlx::postgres::PgPoolOptions;
#[cfg(feature = "database")]
use sqlx::PgPool;
#[cfg(feature = "database")]
use std::time::Duration;
#[cfg(feature = "database")]
use uuid::Uuid;

#[cfg(feature = "database")]
pub struct SqlxSessionRepository {
    pool: PgPool,
}

#[cfg(feature = "database")]
impl SqlxSessionRepository {
    pub async fn new(
        database_url: &str,
        max_connections: u32,
        timeout: Duration,
    ) -> Result<Self, sqlx::Error> {
        let pool = PgPoolOptions::new()
            .max_connections(max_connections)
            .acquire_timeout(timeout)
            .connect(database_url)
            .await?;
        Ok(Self { pool })
    }

    pub fn pool(&self) -> &PgPool {
        &self.pool
    }
}

#[cfg(feature = "database")]
#[async_trait]
impl crate::persistence::SessionRepository for SqlxSessionRepository {
    async fn insert_session(&self, session: &Session) -> Result<(), StoreError> {
        sqlx::query(
            "INSERT INTO cyber.sessions (id, mission_id, status, started_at, last_seen_at, completed_at, token_hash, ip_hash)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)",
        )
        .bind(session.id)
        .bind(session.mission_id)
        .bind(status_to_str(session.status))
        .bind(session.started_at)
        .bind(session.last_seen_at)
        .bind(session.completed_at)
        .bind(session.token_hash.as_slice())
        .bind(session.ip_hash.map(|v| v.as_slice().to_vec()))
        .execute(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(())
    }

    async fn find_by_token_hash(
        &self,
        token_hash: &[u8; 32],
    ) -> Result<Option<Session>, StoreError> {
        let row = sqlx::query_as::<_, SessionRow>(
            "SELECT id, mission_id, status, started_at, last_seen_at, completed_at, token_hash, ip_hash
             FROM cyber.sessions WHERE token_hash = $1",
        )
        .bind(token_hash.as_slice())
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(row.map(SessionRow::into_session))
    }

    async fn update_last_seen(
        &self,
        session_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<(), StoreError> {
        sqlx::query("UPDATE cyber.sessions SET last_seen_at = $2 WHERE id = $1")
            .bind(session_id)
            .bind(now)
            .execute(&self.pool)
            .await
            .map_err(|_| StoreError::Unavailable)?;
        Ok(())
    }

    async fn revoke_session(&self, session_id: Uuid, now: DateTime<Utc>) -> Result<(), StoreError> {
        sqlx::query("UPDATE cyber.sessions SET status = 'expired', last_seen_at = $2 WHERE id = $1 AND status = 'active'")
            .bind(session_id)
            .bind(now)
            .execute(&self.pool)
            .await
            .map_err(|_| StoreError::Unavailable)?;
        Ok(())
    }
}

#[cfg(feature = "database")]
#[derive(sqlx::FromRow)]
struct SessionRow {
    id: Uuid,
    mission_id: Uuid,
    status: String,
    started_at: DateTime<Utc>,
    last_seen_at: DateTime<Utc>,
    completed_at: Option<DateTime<Utc>>,
    token_hash: Vec<u8>,
    ip_hash: Option<Vec<u8>>,
}

#[cfg(feature = "database")]
impl SessionRow {
    fn into_session(self) -> Session {
        let mut token_hash = [0u8; 32];
        if self.token_hash.len() == 32 {
            token_hash.copy_from_slice(&self.token_hash);
        }
        Session {
            id: self.id,
            mission_id: self.mission_id,
            status: str_to_status(&self.status),
            started_at: self.started_at,
            last_seen_at: self.last_seen_at,
            completed_at: self.completed_at,
            token_hash,
            ip_hash: self.ip_hash.and_then(|v| {
                if v.len() == 32 {
                    let mut arr = [0u8; 32];
                    arr.copy_from_slice(&v);
                    Some(arr)
                } else {
                    None
                }
            }),
        }
    }
}

#[cfg(feature = "database")]
fn status_to_str(status: SessionStatus) -> &'static str {
    match status {
        SessionStatus::Active => "active",
        SessionStatus::Completed => "completed",
        SessionStatus::Abandoned => "abandoned",
        SessionStatus::Expired => "expired",
    }
}

#[cfg(feature = "database")]
fn str_to_status(value: &str) -> SessionStatus {
    match value {
        "completed" => SessionStatus::Completed,
        "abandoned" => SessionStatus::Abandoned,
        "expired" => SessionStatus::Expired,
        _ => SessionStatus::Active,
    }
}

#[cfg(feature = "database")]
pub struct SqlxPuzzleRepository {
    pool: PgPool,
}

#[cfg(feature = "database")]
impl SqlxPuzzleRepository {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

#[cfg(test)]
#[allow(clippy::items_after_test_module)]
mod postgres_tests {
    use super::*;
    use crate::persistence::{PuzzleProgressRepository, SessionRepository};

    async fn database() -> Option<(SqlxSessionRepository, SqlxPuzzleRepository)> {
        let Ok(url) = std::env::var("TEST_DATABASE_URL") else {
            return None;
        };
        let sessions = SqlxSessionRepository::new(&url, 4, Duration::from_secs(5))
            .await
            .expect("TEST_DATABASE_URL must connect");
        let puzzles = SqlxPuzzleRepository::new(sessions.pool().clone());
        Some((sessions, puzzles))
    }

    async fn new_session(
        sessions: &SqlxSessionRepository,
        puzzles: &SqlxPuzzleRepository,
    ) -> (Uuid, MissionRecord) {
        let mission = puzzles.default_mission().await.unwrap().unwrap();
        let token = crate::session::token::generate_session_token();
        let hash = crate::session::token::hash_session_token(&token);
        let session = Session::new(mission.id, hash, Utc::now());
        sessions.insert_session(&session).await.unwrap();
        puzzles
            .initialize_session_progress(mission.id, session.id)
            .await
            .unwrap();
        (session.id, mission)
    }

    #[tokio::test]
    #[ignore = "requires TEST_DATABASE_URL with migrations and seeds applied"]
    async fn progression_hint_and_debrief_are_persisted_in_postgres() {
        let Some((sessions, puzzles)) = database().await else {
            return;
        };
        let (session_id, _mission) = new_session(&sessions, &puzzles).await;
        let breach = puzzles
            .get_puzzle_by_slug("breach-trail")
            .await
            .unwrap()
            .unwrap();
        let note = puzzles
            .get_puzzle_by_slug("intercepted-note")
            .await
            .unwrap()
            .unwrap();
        let gate = puzzles
            .get_puzzle_by_slug("stop-the-countdown")
            .await
            .unwrap()
            .unwrap();

        let miss = puzzles
            .submit_attempt(session_id, breach.id, false, 2)
            .await
            .unwrap();
        assert_eq!(miss.wrong_attempts, 1);
        let first = puzzles
            .submit_attempt(session_id, breach.id, true, 3)
            .await
            .unwrap();
        assert_eq!(first.points_awarded, Some(290));
        let locked = puzzles
            .get_progress(session_id, gate.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(locked.state, "locked");

        let hint = puzzles.reveal_hint(session_id, note.id, 1).await.unwrap();
        assert!(hint.charged);
        let repeated = puzzles.reveal_hint(session_id, note.id, 1).await.unwrap();
        assert!(!repeated.charged);
        let second = puzzles
            .submit_attempt(session_id, note.id, true, 2)
            .await
            .unwrap();
        assert_eq!(second.points_awarded, Some(285));
        assert_eq!(second.next_puzzle.as_deref(), Some("stop-the-countdown"));

        let third = puzzles
            .submit_attempt(session_id, gate.id, true, 3)
            .await
            .unwrap();
        assert!(third.mission_completed);
        let debrief = puzzles.get_debrief(session_id).await.unwrap().unwrap();
        assert_eq!(debrief.total, 975);
        assert_eq!(
            debrief
                .puzzles
                .iter()
                .filter(|p| p.state == "solved")
                .count(),
            3
        );
        assert_eq!(
            debrief.puzzles.iter().map(|p| p.hint_penalty).sum::<i32>(),
            15
        );
        let attempts: i64 =
            sqlx::query_scalar("SELECT COUNT(*) FROM cyber.attempts WHERE session_id = $1")
                .bind(session_id)
                .fetch_one(sessions.pool())
                .await
                .unwrap();
        assert_eq!(attempts, 4);
    }

    #[tokio::test]
    #[ignore = "requires TEST_DATABASE_URL with migrations and seeds applied"]
    async fn countdown_terminal_completes_and_recovers_from_postgres() {
        let Some((sessions, puzzles)) = database().await else {
            return;
        };
        let (session_id, _mission) = new_session(&sessions, &puzzles).await;
        let breach = puzzles
            .get_puzzle_by_slug("breach-trail")
            .await
            .unwrap()
            .unwrap();
        let note = puzzles
            .get_puzzle_by_slug("intercepted-note")
            .await
            .unwrap()
            .unwrap();
        let countdown = puzzles
            .get_puzzle_by_slug("stop-the-countdown")
            .await
            .unwrap()
            .unwrap();
        puzzles
            .submit_attempt(session_id, breach.id, true, 3)
            .await
            .unwrap();
        puzzles
            .submit_attempt(session_id, note.id, true, 2)
            .await
            .unwrap();

        let initial = puzzles
            .countdown_state(session_id, countdown.id)
            .await
            .unwrap();
        assert_eq!(initial.stage, 1);
        assert_eq!(initial.remaining_seconds, 720);

        let blocked = puzzles
            .countdown_command(session_id, countdown.id, "block 203.0.113.66")
            .await
            .unwrap();
        assert_eq!(blocked.stage, 2);
        assert!(blocked.attacker_blocked);

        let killed = puzzles
            .countdown_command(session_id, countdown.id, "kill 337")
            .await
            .unwrap();
        assert_eq!(killed.stage, 3);
        assert!(!killed.process_alive);

        sqlx::query(
            "UPDATE cyber.countdown_runs SET restart_at = now() - interval '1 second'
             WHERE session_id = $1",
        )
        .bind(session_id)
        .execute(sessions.pool())
        .await
        .unwrap();
        let restored = puzzles
            .countdown_command(session_id, countdown.id, "ps")
            .await
            .unwrap();
        assert!(restored.process_alive);
        assert!(restored.output.join("\n").contains("338"));

        puzzles
            .countdown_command(session_id, countdown.id, "crontab -r")
            .await
            .unwrap();
        let last_lock = puzzles
            .countdown_command(session_id, countdown.id, "kill 338")
            .await
            .unwrap();
        assert_eq!(last_lock.stage, 4);
        assert!(last_lock.cron_removed);

        let wrong = puzzles
            .countdown_command(session_id, countdown.id, "disarm rex2003")
            .await
            .unwrap();
        assert_eq!(wrong.penalties_seconds, 30);
        assert!(!wrong.solved);

        let saved = puzzles
            .countdown_command(session_id, countdown.id, "disarm moxie1987")
            .await
            .unwrap();
        assert!(saved.solved);
        assert_eq!(saved.status, "saved");
        assert_eq!(saved.total_score, Some(1000));
        assert!(saved.incident_report.join("\n").contains("203.0.113.66"));

        let recovered = puzzles
            .countdown_state(session_id, countdown.id)
            .await
            .unwrap();
        assert_eq!(recovered.status, "saved");
        assert!(recovered.solved);
        let debrief = puzzles.get_debrief(session_id).await.unwrap().unwrap();
        assert_eq!(debrief.total, 1000);
        assert_eq!(
            debrief
                .puzzles
                .iter()
                .filter(|p| p.state == "solved")
                .count(),
            3
        );
    }

    #[tokio::test]
    #[ignore = "requires TEST_DATABASE_URL with migrations and seeds applied"]
    async fn concurrent_postgres_submissions_award_once() {
        let Some((sessions, puzzles)) = database().await else {
            return;
        };
        let (session_id, _mission) = new_session(&sessions, &puzzles).await;
        let breach = puzzles
            .get_puzzle_by_slug("breach-trail")
            .await
            .unwrap()
            .unwrap();
        let puzzles = std::sync::Arc::new(puzzles);
        let mut handles = Vec::new();
        for _ in 0..8 {
            let puzzles = puzzles.clone();
            let id = breach.id;
            handles.push(tokio::spawn(async move {
                puzzles.submit_attempt(session_id, id, true, 3).await
            }));
        }
        let mut awards = 0;
        for handle in handles {
            if handle.await.unwrap().unwrap().awarded {
                awards += 1;
            }
        }
        assert_eq!(awards, 1);
        let progress = puzzles
            .get_progress(session_id, breach.id)
            .await
            .unwrap()
            .unwrap();
        assert_eq!(progress.awarded_points, 300);
    }
}
#[cfg(feature = "database")]
#[derive(sqlx::FromRow)]
struct CountdownRow {
    stage: i32,
    status: String,
    started_at: DateTime<Utc>,
    deadline_at: DateTime<Utc>,
    attacker_blocked: bool,
    process_alive: bool,
    cron_removed: bool,
    restart_at: Option<DateTime<Utc>>,
    penalties_seconds: i32,
    penalty_count: i32,
    hint_mask: i32,
}

#[cfg(feature = "database")]
impl CountdownRow {
    fn into_state(self) -> crate::countdown::RunState {
        crate::countdown::RunState {
            stage: self.stage,
            status: self.status,
            started_at: self.started_at,
            deadline_at: self.deadline_at,
            attacker_blocked: self.attacker_blocked,
            process_alive: self.process_alive,
            cron_removed: self.cron_removed,
            restart_at: self.restart_at,
            penalties_seconds: self.penalties_seconds,
            penalty_count: self.penalty_count,
            hint_mask: self.hint_mask,
        }
    }
}

#[cfg(feature = "database")]
#[derive(sqlx::FromRow)]
struct MissionRow {
    id: Uuid,
    slug: String,
    title: String,
    time_bonus_full_seconds: i32,
    time_bonus_zero_seconds: i32,
}

#[cfg(feature = "database")]
impl MissionRow {
    fn into_record(self) -> MissionRecord {
        MissionRecord {
            id: self.id,
            slug: self.slug,
            title: self.title,
            time_bonus_full_seconds: i64::from(self.time_bonus_full_seconds),
            time_bonus_zero_seconds: i64::from(self.time_bonus_zero_seconds),
        }
    }
}

#[cfg(feature = "database")]
#[async_trait]
impl crate::persistence::PuzzleProgressRepository for SqlxPuzzleRepository {
    async fn get_mission(&self, mission_id: Uuid) -> Result<Option<MissionRecord>, StoreError> {
        let row = sqlx::query_as::<_, MissionRow>(
            "SELECT id, slug, title, time_bonus_full_seconds, time_bonus_zero_seconds
             FROM cyber.missions WHERE id = $1",
        )
        .bind(mission_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(row.map(MissionRow::into_record))
    }

    async fn default_mission(&self) -> Result<Option<MissionRecord>, StoreError> {
        let row = sqlx::query_as::<_, MissionRow>(
            "SELECT id, slug, title, time_bonus_full_seconds, time_bonus_zero_seconds
             FROM cyber.missions WHERE slug = 'operation-blackout'",
        )
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(row.map(MissionRow::into_record))
    }

    async fn initialize_session_progress(
        &self,
        mission_id: Uuid,
        session_id: Uuid,
    ) -> Result<(), StoreError> {
        let result = sqlx::query(
            "INSERT INTO cyber.session_puzzle_progress (session_id, puzzle_id, state)
             SELECT $2, id, CASE WHEN position = 1 THEN 'active' ELSE 'locked' END
             FROM cyber.puzzles WHERE mission_id = $1
             ON CONFLICT (session_id, puzzle_id) DO NOTHING",
        )
        .bind(mission_id)
        .bind(session_id)
        .execute(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        if result.rows_affected() == 0 {
            // An already initialized session is fine. A session whose mission
            // has no puzzles is not.
            let count: i64 = sqlx::query_scalar(
                "SELECT COUNT(*) FROM cyber.session_puzzle_progress WHERE session_id = $1",
            )
            .bind(session_id)
            .fetch_one(&self.pool)
            .await
            .map_err(|_| StoreError::Unavailable)?;
            if count == 0 {
                return Err(StoreError::NotFound);
            }
        }
        Ok(())
    }

    async fn get_puzzle_by_slug(&self, slug: &str) -> Result<Option<PuzzleRecord>, StoreError> {
        let row = sqlx::query_as::<_, (Uuid, Uuid, String, i32, String)>(
            "SELECT id, mission_id, slug, position, category FROM cyber.puzzles WHERE slug = $1",
        )
        .bind(slug)
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(
            row.map(|(id, mission_id, slug, position, category)| PuzzleRecord {
                id,
                mission_id,
                slug,
                position,
                category,
            }),
        )
    }

    async fn get_progress(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<Option<ProgressRecord>, StoreError> {
        let row = sqlx::query_as::<_, (String, i32, i32, i32, Option<DateTime<Utc>>)>(
            "SELECT state, wrong_attempts, awarded_points, revealed_hint_mask, solved_at
             FROM cyber.session_puzzle_progress WHERE session_id = $1 AND puzzle_id = $2",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(row.map(
            |(state, wrong_attempts, awarded_points, revealed_hint_mask, solved_at)| {
                ProgressRecord {
                    state,
                    wrong_attempts,
                    awarded_points,
                    revealed_hint_mask,
                    solved_at,
                }
            },
        ))
    }

    async fn get_session_progress(
        &self,
        session_id: Uuid,
    ) -> Result<Vec<ProgressView>, StoreError> {
        let rows = sqlx::query_as::<
            _,
            (
                String,
                i32,
                String,
                String,
                i32,
                i32,
                i32,
                Option<DateTime<Utc>>,
            ),
        >(
            "SELECT p.slug, p.position, p.category, spp.state, spp.wrong_attempts,
                    spp.awarded_points, spp.revealed_hint_mask, spp.solved_at
             FROM cyber.session_puzzle_progress spp
             JOIN cyber.puzzles p ON p.id = spp.puzzle_id
             WHERE spp.session_id = $1
             ORDER BY p.position",
        )
        .bind(session_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        Ok(rows
            .into_iter()
            .map(
                |(
                    slug,
                    position,
                    category,
                    state,
                    wrong_attempts,
                    awarded_points,
                    revealed_hint_mask,
                    solved_at,
                )| ProgressView {
                    slug,
                    position,
                    category,
                    state,
                    wrong_attempts,
                    awarded_points,
                    revealed_hint_mask,
                    solved_at,
                },
            )
            .collect())
    }

    async fn get_debrief(&self, session_id: Uuid) -> Result<Option<DebriefRecord>, StoreError> {
        let session = sqlx::query_as::<_, (String, DateTime<Utc>, Option<DateTime<Utc>>)>(
            "SELECT status, started_at, completed_at FROM cyber.sessions WHERE id = $1",
        )
        .bind(session_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        let Some((status, started_at, completed_at)) = session else {
            return Ok(None);
        };
        let score = sqlx::query_as::<_, (i32, String)>(
            "SELECT total, rating FROM cyber.scores WHERE session_id = $1",
        )
        .bind(session_id)
        .fetch_optional(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;
        let Some((total, rating)) = score else {
            return Ok(None);
        };

        let rows = sqlx::query_as::<
            _,
            (
                String,
                i32,
                String,
                String,
                i32,
                i32,
                i32,
                Option<DateTime<Utc>>,
            ),
        >(
            "SELECT p.slug, p.position, p.category, spp.state, spp.wrong_attempts,
                    spp.awarded_points, spp.revealed_hint_mask, spp.solved_at
             FROM cyber.session_puzzle_progress spp
             JOIN cyber.puzzles p ON p.id = spp.puzzle_id
             WHERE spp.session_id = $1
             ORDER BY p.position",
        )
        .bind(session_id)
        .fetch_all(&self.pool)
        .await
        .map_err(|_| StoreError::Unavailable)?;

        let mut puzzles = Vec::new();
        let mut point_sum = 0;
        for row in rows {
            let (
                slug,
                position,
                category,
                state,
                wrong_attempts,
                awarded_points,
                revealed_hint_mask,
                solved_at,
            ) = row;
            let mask = revealed_hint_mask.max(0) as u32;
            point_sum += awarded_points;
            puzzles.push(DebriefPuzzle {
                slug,
                position,
                category,
                state,
                wrong_attempts,
                awarded_points,
                hints_used: crate::domain::hints_used(mask),
                hint_penalty: crate::domain::hint_penalty(mask),
                solved_at,
            });
        }

        Ok(Some(DebriefRecord {
            status,
            started_at,
            completed_at,
            total,
            rating,
            time_bonus: (total - point_sum).max(0),
            puzzles,
        }))
    }

    async fn reveal_hint(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        tier: i32,
    ) -> Result<HintOutcome, StoreError> {
        let mut tx = self
            .pool
            .begin()
            .await
            .map_err(|_| StoreError::Unavailable)?;
        let row = sqlx::query_as::<_, (String, i32)>(
            "SELECT state, revealed_hint_mask FROM cyber.session_puzzle_progress
             WHERE session_id = $1 AND puzzle_id = $2 FOR UPDATE",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(|_| StoreError::Unavailable)?
        .ok_or(StoreError::NotFound)?;
        let (state, mask) = row;
        if state == "locked" {
            return Err(StoreError::Locked);
        }
        if state == "solved" {
            return Err(StoreError::Solved);
        }

        let bit = 1i32 << (tier - 1);
        let already = mask & bit != 0;
        if !already {
            let revealed_count = (1..=3)
                .filter(|candidate| mask & (1 << (candidate - 1)) != 0)
                .count();
            if tier as usize != revealed_count + 1 {
                return Err(StoreError::HintSequence);
            }
        }

        let text: Option<String> = sqlx::query_scalar("SELECT cyber_private.get_hint($1, $2)")
            .bind(puzzle_id)
            .bind(tier)
            .fetch_optional(&mut *tx)
            .await
            .map_err(|_| StoreError::Unavailable)?
            .flatten();
        let Some(text) = text else {
            return Err(StoreError::HintUnavailable);
        };

        let revealed_mask = if already {
            mask
        } else {
            sqlx::query(
                "UPDATE cyber.session_puzzle_progress SET revealed_hint_mask = $3
                 WHERE session_id = $1 AND puzzle_id = $2",
            )
            .bind(session_id)
            .bind(puzzle_id)
            .bind(mask | bit)
            .execute(&mut *tx)
            .await
            .map_err(|_| StoreError::Unavailable)?;
            mask | bit
        };
        tx.commit().await.map_err(|_| StoreError::Unavailable)?;
        Ok(HintOutcome {
            tier,
            cost: crate::domain::hint_cost(tier as u32),
            text,
            revealed_mask,
            charged: !already,
        })
    }

    async fn countdown_state(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<crate::persistence::CountdownSnapshot, StoreError> {
        let unavailable = |_| StoreError::Unavailable;
        let now = Utc::now();
        let mut tx = self.pool.begin().await.map_err(unavailable)?;
        sqlx::query(
            "INSERT INTO cyber.countdown_runs (session_id, puzzle_id, deadline_at)
             VALUES ($1, $2, now() + interval '12 minutes')
             ON CONFLICT (session_id) DO NOTHING",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        let row = sqlx::query_as::<_, CountdownRow>(
            "SELECT stage, status, started_at, deadline_at, attacker_blocked,
                    process_alive, cron_removed, restart_at, penalties_seconds,
                    penalty_count, hint_mask
             FROM cyber.countdown_runs WHERE session_id = $1 AND puzzle_id = $2 FOR UPDATE",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(unavailable)?
        .ok_or(StoreError::NotFound)?;
        let mut state = row.into_state();
        crate::countdown::reconcile(&mut state, now);
        sqlx::query(
            "UPDATE cyber.countdown_runs SET status = $2, process_alive = $3, restart_at = $4,
                    deadline_at = $5 WHERE session_id = $1",
        )
        .bind(session_id)
        .bind(&state.status)
        .bind(state.process_alive)
        .bind(state.restart_at)
        .bind(state.deadline_at)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        let mut snapshot =
            super::countdown_snapshot(&state, &crate::countdown::Step::default(), now);
        if state.status == "saved" {
            snapshot.points_awarded = sqlx::query_scalar(
                "SELECT awarded_points FROM cyber.session_puzzle_progress
                 WHERE session_id = $1 AND puzzle_id = $2",
            )
            .bind(session_id)
            .bind(puzzle_id)
            .fetch_optional(&mut *tx)
            .await
            .map_err(unavailable)?
            .flatten();
            snapshot.total_score =
                sqlx::query_scalar("SELECT total FROM cyber.scores WHERE session_id = $1")
                    .bind(session_id)
                    .fetch_optional(&mut *tx)
                    .await
                    .map_err(unavailable)?;
        }
        tx.commit().await.map_err(unavailable)?;
        Ok(snapshot)
    }

    async fn countdown_command(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        command: &str,
    ) -> Result<crate::persistence::CountdownSnapshot, StoreError> {
        let unavailable = |_| StoreError::Unavailable;
        let now = Utc::now();
        let mut tx = self.pool.begin().await.map_err(unavailable)?;
        sqlx::query(
            "INSERT INTO cyber.countdown_runs (session_id, puzzle_id, deadline_at)
             VALUES ($1, $2, now() + interval '12 minutes')
             ON CONFLICT (session_id) DO NOTHING",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        let row = sqlx::query_as::<_, CountdownRow>(
            "SELECT stage, status, started_at, deadline_at, attacker_blocked,
                    process_alive, cron_removed, restart_at, penalties_seconds,
                    penalty_count, hint_mask
             FROM cyber.countdown_runs WHERE session_id = $1 AND puzzle_id = $2 FOR UPDATE",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(unavailable)?
        .ok_or(StoreError::NotFound)?;
        let mut state = row.into_state();
        let step = crate::countdown::execute(&mut state, command, now);
        sqlx::query(
            "UPDATE cyber.countdown_runs SET stage = $2, status = $3, deadline_at = $4,
                    attacker_blocked = $5, process_alive = $6, cron_removed = $7,
                    restart_at = $8, penalties_seconds = $9, penalty_count = $10,
                    hint_mask = $11, completed_at = CASE WHEN $3 = 'saved' THEN now() ELSE completed_at END
             WHERE session_id = $1",
        )
        .bind(session_id)
        .bind(state.stage)
        .bind(&state.status)
        .bind(state.deadline_at)
        .bind(state.attacker_blocked)
        .bind(state.process_alive)
        .bind(state.cron_removed)
        .bind(state.restart_at)
        .bind(state.penalties_seconds)
        .bind(state.penalty_count)
        .bind(state.hint_mask)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        sqlx::query(
            "INSERT INTO cyber.countdown_events
             (session_id, command, accepted, penalty_seconds, stage_after)
             VALUES ($1, $2, $3, $4, $5)",
        )
        .bind(session_id)
        .bind(command)
        .bind(step.accepted)
        .bind(step.penalty_seconds)
        .bind(state.stage)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        tx.commit().await.map_err(unavailable)?;

        let mut snapshot = super::countdown_snapshot(&state, &step, now);
        if step.solved {
            let outcome = self.submit_attempt(session_id, puzzle_id, true, 1).await?;
            snapshot.points_awarded = outcome.points_awarded;
            snapshot.total_score = outcome.total_score;
        }
        Ok(snapshot)
    }

    async fn submit_attempt(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        correct: bool,
        matched_count: i32,
    ) -> Result<SubmitOutcome, StoreError> {
        let unavailable = |_| StoreError::Unavailable;
        let mut tx = self.pool.begin().await.map_err(unavailable)?;

        let (state, wrong_attempts, mask) = sqlx::query_as::<_, (String, i32, i32)>(
            "SELECT state, wrong_attempts, revealed_hint_mask
             FROM cyber.session_puzzle_progress
             WHERE session_id = $1 AND puzzle_id = $2 FOR UPDATE",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .fetch_optional(&mut *tx)
        .await
        .map_err(unavailable)?
        .ok_or(StoreError::NotFound)?;

        if state == "locked" {
            return Err(StoreError::Locked);
        }

        sqlx::query("INSERT INTO cyber.attempts (session_id, puzzle_id, correct, matched_count) VALUES ($1, $2, $3, $4)")
            .bind(session_id)
            .bind(puzzle_id)
            .bind(correct)
            .bind(matched_count)
            .execute(&mut *tx)
            .await
            .map_err(unavailable)?;

        if state == "solved" {
            tx.commit().await.map_err(unavailable)?;
            return Ok(SubmitOutcome {
                awarded: false,
                wrong_attempts,
                points_awarded: None,
                state: "solved".to_string(),
                next_puzzle: None,
                mission_completed: false,
                total_score: None,
            });
        }

        let (mission_id, position): (Uuid, i32) =
            sqlx::query_as("SELECT mission_id, position FROM cyber.puzzles WHERE id = $1")
                .bind(puzzle_id)
                .fetch_one(&mut *tx)
                .await
                .map_err(unavailable)?;

        if !correct {
            let next_wrong = wrong_attempts + 1;
            sqlx::query(
                "UPDATE cyber.session_puzzle_progress SET wrong_attempts = $3
                 WHERE session_id = $1 AND puzzle_id = $2 AND state <> 'solved'",
            )
            .bind(session_id)
            .bind(puzzle_id)
            .bind(next_wrong)
            .execute(&mut *tx)
            .await
            .map_err(unavailable)?;
            tx.commit().await.map_err(unavailable)?;
            return Ok(SubmitOutcome {
                awarded: false,
                wrong_attempts: next_wrong,
                points_awarded: None,
                state: "active".to_string(),
                next_puzzle: None,
                mission_completed: false,
                total_score: None,
            });
        }

        let hint_penalty = crate::domain::hint_penalty(mask.max(0) as u32);
        let points =
            crate::domain::puzzle_points(wrong_attempts.max(0) as u32, hint_penalty as u32);
        let updated = sqlx::query(
            "UPDATE cyber.session_puzzle_progress
             SET state = 'solved', solved_at = now(), awarded_points = $3
             WHERE session_id = $1 AND puzzle_id = $2 AND state <> 'solved'",
        )
        .bind(session_id)
        .bind(puzzle_id)
        .bind(points)
        .execute(&mut *tx)
        .await
        .map_err(unavailable)?;
        if updated.rows_affected() != 1 {
            return Err(StoreError::Unavailable);
        }

        let next = sqlx::query_as::<_, (Uuid, String, String)>(
            "SELECT p.id, p.slug, spp.state
             FROM cyber.puzzles p
             JOIN cyber.session_puzzle_progress spp
               ON spp.puzzle_id = p.id AND spp.session_id = $1
             WHERE p.mission_id = $2 AND p.position = $3",
        )
        .bind(session_id)
        .bind(mission_id)
        .bind(position + 1)
        .fetch_optional(&mut *tx)
        .await
        .map_err(unavailable)?;

        let mut next_puzzle = None;
        if let Some((next_id, next_slug, next_state)) = next {
            if next_state == "locked" {
                sqlx::query(
                    "UPDATE cyber.session_puzzle_progress SET state = 'active'
                     WHERE session_id = $1 AND puzzle_id = $2 AND state = 'locked'",
                )
                .bind(session_id)
                .bind(next_id)
                .execute(&mut *tx)
                .await
                .map_err(unavailable)?;
            }
            next_puzzle = Some(next_slug);
        }

        let mut mission_completed = false;
        let mut total_score = None;
        if position == 3 {
            let (status, started_at): (String, DateTime<Utc>) = sqlx::query_as(
                "SELECT status, started_at FROM cyber.sessions WHERE id = $1 FOR UPDATE",
            )
            .bind(session_id)
            .fetch_one(&mut *tx)
            .await
            .map_err(unavailable)?;

            if status != "completed" {
                let point_sum: i32 = sqlx::query_scalar(
                    "SELECT COALESCE(SUM(awarded_points), 0)::int
                     FROM cyber.session_puzzle_progress WHERE session_id = $1",
                )
                .bind(session_id)
                .fetch_one(&mut *tx)
                .await
                .map_err(unavailable)?;
                let elapsed: i64 = sqlx::query_scalar(
                    "SELECT GREATEST(0, EXTRACT(EPOCH FROM (now() - $1))::bigint)",
                )
                .bind(started_at)
                .fetch_one(&mut *tx)
                .await
                .map_err(unavailable)?;
                let (_full, zero): (i32, i32) = sqlx::query_as(
                    "SELECT time_bonus_full_seconds, time_bonus_zero_seconds
                     FROM cyber.missions WHERE id = $1",
                )
                .bind(mission_id)
                .fetch_one(&mut *tx)
                .await
                .map_err(unavailable)?;
                let bonus = crate::domain::time_bonus(elapsed.min(zero as i64));
                let total = point_sum + bonus;
                let rating = crate::domain::rating(total);
                sqlx::query(
                    "INSERT INTO cyber.scores (session_id, total, rating)
                     VALUES ($1, $2, $3) ON CONFLICT (session_id) DO NOTHING",
                )
                .bind(session_id)
                .bind(total)
                .bind(rating)
                .execute(&mut *tx)
                .await
                .map_err(unavailable)?;
                sqlx::query(
                    "UPDATE cyber.sessions
                     SET status = 'completed', completed_at = now()
                     WHERE id = $1 AND status <> 'completed'",
                )
                .bind(session_id)
                .execute(&mut *tx)
                .await
                .map_err(unavailable)?;
                mission_completed = true;
                total_score = Some(total);
            }
            if total_score.is_none() {
                total_score =
                    sqlx::query_scalar("SELECT total FROM cyber.scores WHERE session_id = $1")
                        .bind(session_id)
                        .fetch_optional(&mut *tx)
                        .await
                        .map_err(unavailable)?;
            }
        }

        tx.commit().await.map_err(unavailable)?;
        Ok(SubmitOutcome {
            awarded: true,
            wrong_attempts,
            points_awarded: Some(points),
            state: "solved".to_string(),
            next_puzzle,
            mission_completed,
            total_score,
        })
    }
}
