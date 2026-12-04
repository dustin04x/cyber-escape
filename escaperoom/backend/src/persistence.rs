use crate::session::Session;
#[cfg(feature = "database")]
pub mod sqlx;
use async_trait::async_trait;
use chrono::{DateTime, Utc};
use std::collections::HashMap;
use std::fmt;
use std::sync::Mutex;
use uuid::Uuid;

#[derive(Debug)]
pub enum StoreError {
    Unavailable,
    Locked,
    Solved,
    HintSequence,
    HintUnavailable,
    NotFound,
}

impl fmt::Display for StoreError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let message = match self {
            Self::Unavailable => "store unavailable",
            Self::Locked => "puzzle locked",
            Self::Solved => "puzzle already solved",
            Self::HintSequence => "hint sequence invalid",
            Self::HintUnavailable => "hint unavailable",
            Self::NotFound => "record not found",
        };
        write!(f, "{message}")
    }
}

impl std::error::Error for StoreError {}

#[async_trait]
pub trait SessionRepository: Send + Sync {
    async fn insert_session(&self, session: &Session) -> Result<(), StoreError>;
    async fn find_by_token_hash(
        &self,
        token_hash: &[u8; 32],
    ) -> Result<Option<Session>, StoreError>;
    async fn update_last_seen(
        &self,
        session_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<(), StoreError>;
    async fn revoke_session(&self, session_id: Uuid, now: DateTime<Utc>) -> Result<(), StoreError>;
}

// Test double only. This is not a production persistence implementation.
pub struct InMemorySessionRepository {
    sessions: Mutex<Vec<Session>>,
}

impl InMemorySessionRepository {
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(Vec::new()),
        }
    }
}

impl Default for InMemorySessionRepository {
    fn default() -> Self {
        Self::new()
    }
}

#[async_trait]
impl SessionRepository for InMemorySessionRepository {
    async fn insert_session(&self, session: &Session) -> Result<(), StoreError> {
        self.sessions
            .lock()
            .map_err(|_| StoreError::Unavailable)?
            .push(session.clone());
        Ok(())
    }

    async fn find_by_token_hash(
        &self,
        token_hash: &[u8; 32],
    ) -> Result<Option<Session>, StoreError> {
        let sessions = self.sessions.lock().map_err(|_| StoreError::Unavailable)?;
        Ok(sessions
            .iter()
            .find(|s| s.token_hash == *token_hash)
            .cloned())
    }

    async fn update_last_seen(
        &self,
        session_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<(), StoreError> {
        let mut sessions = self.sessions.lock().map_err(|_| StoreError::Unavailable)?;
        if let Some(session) = sessions.iter_mut().find(|s| s.id == session_id) {
            session.last_seen_at = now;
        }
        Ok(())
    }

    async fn revoke_session(&self, session_id: Uuid, now: DateTime<Utc>) -> Result<(), StoreError> {
        let mut sessions = self.sessions.lock().map_err(|_| StoreError::Unavailable)?;
        if let Some(session) = sessions.iter_mut().find(|s| s.id == session_id) {
            session.status = crate::session::SessionStatus::Expired;
            session.last_seen_at = now;
        }
        Ok(())
    }
}

#[async_trait]
impl SessionRepository for std::sync::Arc<dyn SessionRepository + Send + Sync> {
    async fn insert_session(&self, session: &Session) -> Result<(), StoreError> {
        self.as_ref().insert_session(session).await
    }
    async fn find_by_token_hash(
        &self,
        token_hash: &[u8; 32],
    ) -> Result<Option<Session>, StoreError> {
        self.as_ref().find_by_token_hash(token_hash).await
    }
    async fn update_last_seen(
        &self,
        session_id: Uuid,
        now: DateTime<Utc>,
    ) -> Result<(), StoreError> {
        self.as_ref().update_last_seen(session_id, now).await
    }
    async fn revoke_session(&self, session_id: Uuid, now: DateTime<Utc>) -> Result<(), StoreError> {
        self.as_ref().revoke_session(session_id, now).await
    }
}

#[derive(Clone)]
pub struct MissionRecord {
    pub id: Uuid,
    pub slug: String,
    pub title: String,
    pub time_bonus_full_seconds: i64,
    pub time_bonus_zero_seconds: i64,
}

#[derive(Clone)]
pub struct PuzzleRecord {
    pub id: Uuid,
    pub mission_id: Uuid,
    pub slug: String,
    pub position: i32,
    pub category: String,
}

pub struct ProgressRecord {
    pub state: String,
    pub wrong_attempts: i32,
    pub awarded_points: i32,
    pub revealed_hint_mask: i32,
    pub solved_at: Option<DateTime<Utc>>,
}

#[derive(Clone)]
pub struct ProgressView {
    pub slug: String,
    pub position: i32,
    pub category: String,
    pub state: String,
    pub wrong_attempts: i32,
    pub awarded_points: i32,
    pub revealed_hint_mask: i32,
    pub solved_at: Option<DateTime<Utc>>,
}

pub struct AttemptRecord {
    pub session_id: Uuid,
    pub puzzle_id: Uuid,
    pub correct: bool,
    pub matched_count: i32,
}

/// Result of an atomic attempt submission.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct SubmitOutcome {
    pub awarded: bool,
    pub wrong_attempts: i32,
    pub points_awarded: Option<i32>,
    pub state: String,
    pub next_puzzle: Option<String>,
    pub mission_completed: bool,
    pub total_score: Option<i32>,
}

#[derive(Debug, Clone)]
pub struct CountdownSnapshot {
    pub stage: i32,
    pub status: String,
    pub remaining_seconds: i64,
    pub elapsed_seconds: i64,
    pub started_at: DateTime<Utc>,
    pub penalties_seconds: i32,
    pub penalty_count: i32,
    pub hint_mask: i32,
    pub attacker_blocked: bool,
    pub process_alive: bool,
    pub cron_removed: bool,
    pub restart_seconds: Option<i64>,
    pub accepted: bool,
    pub output: Vec<String>,
    pub z3r0: Option<String>,
    pub lesson: Option<String>,
    pub clear: bool,
    pub solved: bool,
    pub destroyed: bool,
    pub points_awarded: Option<i32>,
    pub total_score: Option<i32>,
    pub incident_report: Vec<String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct HintOutcome {
    pub tier: i32,
    pub cost: i32,
    pub text: String,
    pub revealed_mask: i32,
    pub charged: bool,
}

#[derive(Clone)]
pub struct DebriefPuzzle {
    pub slug: String,
    pub position: i32,
    pub category: String,
    pub state: String,
    pub wrong_attempts: i32,
    pub awarded_points: i32,
    pub hints_used: Vec<u32>,
    pub hint_penalty: i32,
    pub solved_at: Option<DateTime<Utc>>,
}

#[derive(Clone)]
pub struct DebriefRecord {
    pub status: String,
    pub started_at: DateTime<Utc>,
    pub completed_at: Option<DateTime<Utc>>,
    pub total: i32,
    pub rating: String,
    pub time_bonus: i32,
    pub puzzles: Vec<DebriefPuzzle>,
}

#[async_trait]
pub trait PuzzleProgressRepository: Send + Sync {
    async fn get_mission(&self, mission_id: Uuid) -> Result<Option<MissionRecord>, StoreError>;
    async fn default_mission(&self) -> Result<Option<MissionRecord>, StoreError>;
    async fn initialize_session_progress(
        &self,
        mission_id: Uuid,
        session_id: Uuid,
    ) -> Result<(), StoreError>;
    async fn get_puzzle_by_slug(&self, slug: &str) -> Result<Option<PuzzleRecord>, StoreError>;
    async fn get_progress(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<Option<ProgressRecord>, StoreError>;
    async fn get_session_progress(&self, session_id: Uuid)
        -> Result<Vec<ProgressView>, StoreError>;
    async fn get_debrief(&self, session_id: Uuid) -> Result<Option<DebriefRecord>, StoreError>;
    async fn reveal_hint(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        tier: i32,
    ) -> Result<HintOutcome, StoreError>;

    /// Return the authoritative countdown state, creating a run on first use.
    /// Persisted deadlines are never derived from the browser clock.
    async fn countdown_state(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<CountdownSnapshot, StoreError>;

    /// Validate one simulated terminal command. State-changing transitions are
    /// row-locked by the SQL implementation.
    async fn countdown_command(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        command: &str,
    ) -> Result<CountdownSnapshot, StoreError>;

    /// Records the attempt and, for a correct answer, completes the puzzle,
    /// unlocks the next puzzle, and writes the final score in the same
    /// transaction. Points are derived from the locked progress row and the
    /// server-side hint mask, never from the client.
    async fn submit_attempt(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        correct: bool,
        matched_count: i32,
    ) -> Result<SubmitOutcome, StoreError>;
}

struct MemoryProgress {
    session_id: Uuid,
    puzzle_id: Uuid,
    state: String,
    wrong_attempts: i32,
    awarded_points: i32,
    revealed_hint_mask: i32,
    solved_at: Option<DateTime<Utc>>,
}

pub struct InMemoryPuzzleRepository {
    mission: MissionRecord,
    puzzles: Vec<PuzzleRecord>,
    progress: Mutex<Vec<MemoryProgress>>,
    attempts: Mutex<Vec<AttemptRecord>>,
    scores: Mutex<HashMap<Uuid, (i32, String)>>,
    hints: HashMap<(String, i32), String>,
    countdown_runs: Mutex<HashMap<Uuid, crate::countdown::RunState>>,
}

impl InMemoryPuzzleRepository {
    pub fn new() -> Self {
        let mission_id = Uuid::new_v4();
        let mission = MissionRecord {
            id: mission_id,
            slug: "operation-blackout".to_string(),
            title: "OPERATION: BLACKOUT".to_string(),
            time_bonus_full_seconds: 900,
            time_bonus_zero_seconds: 3600,
        };
        let puzzles = vec![
            PuzzleRecord {
                id: Uuid::new_v4(),
                mission_id,
                slug: "breach-trail".to_string(),
                position: 1,
                category: "forensics".to_string(),
            },
            PuzzleRecord {
                id: Uuid::new_v4(),
                mission_id,
                slug: "intercepted-note".to_string(),
                position: 2,
                category: "cryptography".to_string(),
            },
            PuzzleRecord {
                id: Uuid::new_v4(),
                mission_id,
                slug: "stop-the-countdown".to_string(),
                position: 3,
                category: "incident_response".to_string(),
            },
        ];
        let mut hints = HashMap::new();
        for slug in ["breach-trail", "intercepted-note", "stop-the-countdown"] {
            for tier in 1..=3 {
                hints.insert((slug.to_string(), tier), format!("{slug} hint {tier}"));
            }
        }
        Self {
            mission,
            puzzles,
            progress: Mutex::new(Vec::new()),
            attempts: Mutex::new(Vec::new()),
            scores: Mutex::new(HashMap::new()),
            hints,
            countdown_runs: Mutex::new(HashMap::new()),
        }
    }

    fn mission(&self) -> MissionRecord {
        self.mission.clone()
    }

    fn puzzle_by_slug(&self, slug: &str) -> Option<PuzzleRecord> {
        self.puzzles.iter().find(|p| p.slug == slug).cloned()
    }

    fn puzzle_by_id(&self, id: Uuid) -> Option<PuzzleRecord> {
        self.puzzles.iter().find(|p| p.id == id).cloned()
    }

    fn ensure_progress<'a>(
        &self,
        progress: &'a mut Vec<MemoryProgress>,
        session_id: Uuid,
        puzzle: &PuzzleRecord,
    ) -> Result<&'a mut MemoryProgress, StoreError> {
        if !progress
            .iter()
            .any(|p| p.session_id == session_id && p.puzzle_id == puzzle.id)
        {
            if puzzle.position != 1 {
                return Err(StoreError::Locked);
            }
            progress.push(MemoryProgress {
                session_id,
                puzzle_id: puzzle.id,
                state: "active".to_string(),
                wrong_attempts: 0,
                awarded_points: 0,
                revealed_hint_mask: 0,
                solved_at: None,
            });
        }
        progress
            .iter_mut()
            .find(|p| p.session_id == session_id && p.puzzle_id == puzzle.id)
            .ok_or(StoreError::NotFound)
    }

    fn debrief_locked(
        &self,
        session_id: Uuid,
        score: (i32, String),
    ) -> Result<Option<DebriefRecord>, StoreError> {
        let progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        let mut puzzles = Vec::new();
        let mut point_sum = 0;
        for puzzle in &self.puzzles {
            let Some(record) = progress
                .iter()
                .find(|p| p.session_id == session_id && p.puzzle_id == puzzle.id)
            else {
                continue;
            };
            let hints_used = crate::domain::hints_used(record.revealed_hint_mask.max(0) as u32);
            let hint_penalty = crate::domain::hint_penalty(record.revealed_hint_mask.max(0) as u32);
            point_sum += record.awarded_points;
            puzzles.push(DebriefPuzzle {
                slug: puzzle.slug.clone(),
                position: puzzle.position,
                category: puzzle.category.clone(),
                state: record.state.clone(),
                wrong_attempts: record.wrong_attempts,
                awarded_points: record.awarded_points,
                hints_used,
                hint_penalty,
                solved_at: record.solved_at,
            });
        }
        Ok(Some(DebriefRecord {
            status: "completed".to_string(),
            started_at: Utc::now(),
            completed_at: Some(Utc::now()),
            total: score.0,
            rating: score.1,
            time_bonus: (score.0 - point_sum).max(0),
            puzzles,
        }))
    }
}

impl Default for InMemoryPuzzleRepository {
    fn default() -> Self {
        Self::new()
    }
}

fn countdown_snapshot(
    state: &crate::countdown::RunState,
    step: &crate::countdown::Step,
    now: DateTime<Utc>,
) -> CountdownSnapshot {
    CountdownSnapshot {
        stage: state.stage,
        status: state.status.clone(),
        remaining_seconds: state.remaining_seconds(now),
        elapsed_seconds: now
            .signed_duration_since(state.started_at)
            .to_std()
            .map(|d| d.as_secs() as i64)
            .unwrap_or(0),
        started_at: state.started_at,
        penalties_seconds: state.penalties_seconds,
        penalty_count: state.penalty_count,
        hint_mask: state.hint_mask,
        attacker_blocked: state.attacker_blocked,
        process_alive: state.process_alive,
        cron_removed: state.cron_removed,
        restart_seconds: state
            .restart_at
            .map(|deadline| (deadline - now).num_seconds().max(0)),
        accepted: step.accepted,
        output: step.output.clone(),
        z3r0: step.z3r0.clone(),
        lesson: step.lesson.clone(),
        clear: step.clear,
        solved: state.status == "saved",
        destroyed: state.status == "destroyed",
        points_awarded: None,
        total_score: None,
        incident_report: crate::countdown::incident_report(state, now),
    }
}

#[async_trait]
impl PuzzleProgressRepository for InMemoryPuzzleRepository {
    async fn get_mission(&self, mission_id: Uuid) -> Result<Option<MissionRecord>, StoreError> {
        Ok((self.mission.id == mission_id).then(|| self.mission()))
    }

    async fn default_mission(&self) -> Result<Option<MissionRecord>, StoreError> {
        Ok(Some(self.mission()))
    }

    async fn initialize_session_progress(
        &self,
        mission_id: Uuid,
        session_id: Uuid,
    ) -> Result<(), StoreError> {
        if self.mission.id != mission_id {
            return Err(StoreError::NotFound);
        }
        let mut progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        for puzzle in &self.puzzles {
            if progress
                .iter()
                .any(|p| p.session_id == session_id && p.puzzle_id == puzzle.id)
            {
                continue;
            }
            progress.push(MemoryProgress {
                session_id,
                puzzle_id: puzzle.id,
                state: if puzzle.position == 1 {
                    "active".to_string()
                } else {
                    "locked".to_string()
                },
                wrong_attempts: 0,
                awarded_points: 0,
                revealed_hint_mask: 0,
                solved_at: None,
            });
        }
        Ok(())
    }

    async fn get_puzzle_by_slug(&self, slug: &str) -> Result<Option<PuzzleRecord>, StoreError> {
        Ok(self.puzzle_by_slug(slug))
    }

    async fn get_progress(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<Option<ProgressRecord>, StoreError> {
        let progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        Ok(progress
            .iter()
            .find(|p| p.session_id == session_id && p.puzzle_id == puzzle_id)
            .map(|p| ProgressRecord {
                state: p.state.clone(),
                wrong_attempts: p.wrong_attempts,
                awarded_points: p.awarded_points,
                revealed_hint_mask: p.revealed_hint_mask,
                solved_at: p.solved_at,
            }))
    }

    async fn get_session_progress(
        &self,
        session_id: Uuid,
    ) -> Result<Vec<ProgressView>, StoreError> {
        let progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        let mut views = Vec::new();
        for puzzle in &self.puzzles {
            if let Some(record) = progress
                .iter()
                .find(|p| p.session_id == session_id && p.puzzle_id == puzzle.id)
            {
                views.push(ProgressView {
                    slug: puzzle.slug.clone(),
                    position: puzzle.position,
                    category: puzzle.category.clone(),
                    state: record.state.clone(),
                    wrong_attempts: record.wrong_attempts,
                    awarded_points: record.awarded_points,
                    revealed_hint_mask: record.revealed_hint_mask,
                    solved_at: record.solved_at,
                });
            }
        }
        Ok(views)
    }

    async fn get_debrief(&self, session_id: Uuid) -> Result<Option<DebriefRecord>, StoreError> {
        let score = self
            .scores
            .lock()
            .map_err(|_| StoreError::Unavailable)?
            .get(&session_id)
            .cloned();
        match score {
            Some(score) => self.debrief_locked(session_id, score),
            None => Ok(None),
        }
    }

    async fn reveal_hint(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        tier: i32,
    ) -> Result<HintOutcome, StoreError> {
        let puzzle = self.puzzle_by_id(puzzle_id).ok_or(StoreError::NotFound)?;
        let mut progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        let record = self.ensure_progress(&mut progress, session_id, &puzzle)?;
        if record.state == "locked" {
            return Err(StoreError::Locked);
        }
        if record.state == "solved" {
            return Err(StoreError::Solved);
        }
        let bit = 1i32 << (tier - 1);
        let already = record.revealed_hint_mask & bit != 0;
        if !already {
            let revealed_count = (1..=3)
                .filter(|candidate| record.revealed_hint_mask & (1 << (candidate - 1)) != 0)
                .count();
            if tier as usize != revealed_count + 1 {
                return Err(StoreError::HintSequence);
            }
        }
        let text = self
            .hints
            .get(&(puzzle.slug.clone(), tier))
            .cloned()
            .ok_or(StoreError::HintUnavailable)?;
        if !already {
            record.revealed_hint_mask |= bit;
        }
        Ok(HintOutcome {
            tier,
            cost: crate::domain::hint_cost(tier as u32),
            text,
            revealed_mask: record.revealed_hint_mask,
            charged: !already,
        })
    }

    async fn countdown_state(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<CountdownSnapshot, StoreError> {
        let now = Utc::now();
        let mut runs = self
            .countdown_runs
            .lock()
            .map_err(|_| StoreError::Unavailable)?;
        let state = runs
            .entry(session_id)
            .or_insert_with(|| crate::countdown::RunState::new(now));
        crate::countdown::reconcile(state, now);
        let mut snapshot = countdown_snapshot(state, &crate::countdown::Step::default(), now);
        let saved = state.status == "saved";
        drop(runs);
        if saved {
            let progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
            snapshot.points_awarded = progress
                .iter()
                .find(|entry| entry.session_id == session_id && entry.puzzle_id == puzzle_id)
                .map(|entry| entry.awarded_points);
            drop(progress);
            snapshot.total_score = self
                .scores
                .lock()
                .map_err(|_| StoreError::Unavailable)?
                .get(&session_id)
                .map(|(total, _)| *total);
        }
        Ok(snapshot)
    }

    async fn countdown_command(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        command: &str,
    ) -> Result<CountdownSnapshot, StoreError> {
        let now = Utc::now();
        let (step, mut snapshot) = {
            let mut runs = self
                .countdown_runs
                .lock()
                .map_err(|_| StoreError::Unavailable)?;
            let state = runs
                .entry(session_id)
                .or_insert_with(|| crate::countdown::RunState::new(now));
            let step = crate::countdown::execute(state, command, now);
            let snapshot = countdown_snapshot(state, &step, now);
            (step, snapshot)
        };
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
        let puzzle = self.puzzle_by_id(puzzle_id).ok_or(StoreError::NotFound)?;
        let mut attempts = self.attempts.lock().map_err(|_| StoreError::Unavailable)?;
        let mut progress = self.progress.lock().map_err(|_| StoreError::Unavailable)?;
        let (state, wrong_attempts, mask_raw) = {
            let record = self.ensure_progress(&mut progress, session_id, &puzzle)?;
            (
                record.state.clone(),
                record.wrong_attempts,
                record.revealed_hint_mask,
            )
        };
        attempts.push(AttemptRecord {
            session_id,
            puzzle_id,
            correct,
            matched_count,
        });

        if state == "locked" {
            return Err(StoreError::Locked);
        }
        if state == "solved" {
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

        if !correct {
            let next_wrong = wrong_attempts + 1;
            if let Some(record) = progress
                .iter_mut()
                .find(|p| p.session_id == session_id && p.puzzle_id == puzzle_id)
            {
                record.wrong_attempts = next_wrong;
            }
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

        let mask = mask_raw.max(0) as u32;
        let points = crate::domain::puzzle_points(
            wrong_attempts.max(0) as u32,
            crate::domain::hint_penalty(mask) as u32,
        );
        if let Some(record) = progress
            .iter_mut()
            .find(|p| p.session_id == session_id && p.puzzle_id == puzzle_id)
        {
            record.state = "solved".to_string();
            record.awarded_points = points;
            record.solved_at = Some(Utc::now());
        }

        let mut next_puzzle = None;
        if puzzle.position < 3 {
            if let Some(next) = self
                .puzzles
                .iter()
                .find(|p| p.mission_id == puzzle.mission_id && p.position == puzzle.position + 1)
            {
                if let Some(next_progress) = progress
                    .iter_mut()
                    .find(|p| p.session_id == session_id && p.puzzle_id == next.id)
                {
                    if next_progress.state == "locked" {
                        next_progress.state = "active".to_string();
                    }
                }
                next_puzzle = Some(next.slug.clone());
            }
        }

        let mut mission_completed = false;
        let mut total_score = None;
        if puzzle.position == 3 {
            let point_sum: i32 = progress
                .iter()
                .filter(|p| p.session_id == session_id)
                .map(|p| p.awarded_points)
                .sum();
            let bonus = crate::domain::time_bonus(0);
            let total = point_sum + bonus;
            let rating = crate::domain::rating(total).to_string();
            self.scores
                .lock()
                .map_err(|_| StoreError::Unavailable)?
                .entry(session_id)
                .or_insert((total, rating));
            mission_completed = true;
            total_score = Some(total);
        }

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

#[async_trait]
impl PuzzleProgressRepository for std::sync::Arc<dyn PuzzleProgressRepository + Send + Sync> {
    async fn get_mission(&self, mission_id: Uuid) -> Result<Option<MissionRecord>, StoreError> {
        self.as_ref().get_mission(mission_id).await
    }
    async fn default_mission(&self) -> Result<Option<MissionRecord>, StoreError> {
        self.as_ref().default_mission().await
    }
    async fn initialize_session_progress(
        &self,
        mission_id: Uuid,
        session_id: Uuid,
    ) -> Result<(), StoreError> {
        self.as_ref()
            .initialize_session_progress(mission_id, session_id)
            .await
    }
    async fn get_puzzle_by_slug(&self, slug: &str) -> Result<Option<PuzzleRecord>, StoreError> {
        self.as_ref().get_puzzle_by_slug(slug).await
    }
    async fn get_progress(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<Option<ProgressRecord>, StoreError> {
        self.as_ref().get_progress(session_id, puzzle_id).await
    }
    async fn get_session_progress(
        &self,
        session_id: Uuid,
    ) -> Result<Vec<ProgressView>, StoreError> {
        self.as_ref().get_session_progress(session_id).await
    }
    async fn get_debrief(&self, session_id: Uuid) -> Result<Option<DebriefRecord>, StoreError> {
        self.as_ref().get_debrief(session_id).await
    }
    async fn reveal_hint(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        tier: i32,
    ) -> Result<HintOutcome, StoreError> {
        self.as_ref().reveal_hint(session_id, puzzle_id, tier).await
    }
    async fn submit_attempt(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        correct: bool,
        matched_count: i32,
    ) -> Result<SubmitOutcome, StoreError> {
        self.as_ref()
            .submit_attempt(session_id, puzzle_id, correct, matched_count)
            .await
    }
    async fn countdown_state(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
    ) -> Result<CountdownSnapshot, StoreError> {
        self.as_ref().countdown_state(session_id, puzzle_id).await
    }
    async fn countdown_command(
        &self,
        session_id: Uuid,
        puzzle_id: Uuid,
        command: &str,
    ) -> Result<CountdownSnapshot, StoreError> {
        self.as_ref()
            .countdown_command(session_id, puzzle_id, command)
            .await
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;

    async fn puzzle_id(repo: &InMemoryPuzzleRepository, slug: &str) -> uuid::Uuid {
        repo.get_puzzle_by_slug(slug).await.unwrap().unwrap().id
    }

    async fn initialized_session(repo: &InMemoryPuzzleRepository) -> uuid::Uuid {
        let session_id = uuid::Uuid::new_v4();
        let mission = repo.default_mission().await.unwrap().unwrap();
        repo.initialize_session_progress(mission.id, session_id)
            .await
            .unwrap();
        session_id
    }

    #[tokio::test]
    async fn session_bootstrap_locks_later_puzzles() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        let progress = repo.get_session_progress(session_id).await.unwrap();
        assert_eq!(progress.len(), 3);
        assert_eq!(progress[0].state, "active");
        assert_eq!(progress[1].state, "locked");
        assert_eq!(progress[2].state, "locked");
    }

    #[tokio::test]
    async fn incorrect_submission_increments_wrong_attempts() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        let id = puzzle_id(&repo, "breach-trail").await;
        let outcome = repo.submit_attempt(session_id, id, false, 1).await.unwrap();
        assert_eq!(outcome.wrong_attempts, 1);
        assert!(!outcome.awarded);
        let progress = repo.get_progress(session_id, id).await.unwrap().unwrap();
        assert_eq!(progress.state, "active");
        assert_eq!(progress.wrong_attempts, 1);
    }

    #[tokio::test]
    async fn correct_submission_unlocks_next_and_awards_once() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        let id = puzzle_id(&repo, "breach-trail").await;
        let first = repo.submit_attempt(session_id, id, true, 3).await.unwrap();
        assert!(first.awarded);
        assert_eq!(first.next_puzzle.as_deref(), Some("intercepted-note"));
        let second = repo.submit_attempt(session_id, id, true, 3).await.unwrap();
        assert!(!second.awarded);
        assert_eq!(second.points_awarded, None);
        let progress = repo.get_session_progress(session_id).await.unwrap();
        assert_eq!(progress[0].state, "solved");
        assert_eq!(progress[1].state, "active");
        assert_eq!(progress[1].awarded_points, 0);
    }

    #[tokio::test]
    async fn locked_puzzle_cannot_be_attempted() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        let id = puzzle_id(&repo, "intercepted-note").await;
        assert!(matches!(
            repo.submit_attempt(session_id, id, true, 2).await,
            Err(StoreError::Locked)
        ));
    }

    #[tokio::test]
    async fn hints_are_sequential_idempotent_and_penalise_score() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        let id = puzzle_id(&repo, "breach-trail").await;
        let first = repo.reveal_hint(session_id, id, 1).await.unwrap();
        assert!(first.charged);
        assert_eq!(first.cost, 15);
        let again = repo.reveal_hint(session_id, id, 1).await.unwrap();
        assert!(!again.charged);
        assert!(matches!(
            repo.reveal_hint(session_id, id, 3).await,
            Err(StoreError::HintSequence)
        ));
        let outcome = repo.submit_attempt(session_id, id, true, 3).await.unwrap();
        assert_eq!(outcome.points_awarded, Some(285));
    }

    #[tokio::test]
    async fn progression_is_isolated_per_session() {
        let repo = Arc::new(InMemoryPuzzleRepository::new());
        let solved_session = initialized_session(&repo).await;
        let other_session = initialized_session(&repo).await;
        let id = puzzle_id(&repo, "breach-trail").await;
        repo.submit_attempt(solved_session, id, true, 3)
            .await
            .unwrap();
        let other = repo.get_session_progress(other_session).await.unwrap();
        assert_eq!(other[0].state, "active");
        assert_eq!(other[1].state, "locked");
    }

    #[tokio::test]
    async fn completing_third_puzzle_writes_debrief_score() {
        let repo = InMemoryPuzzleRepository::new();
        let session_id = initialized_session(&repo).await;
        for slug in ["breach-trail", "intercepted-note", "stop-the-countdown"] {
            let id = puzzle_id(&repo, slug).await;
            repo.submit_attempt(session_id, id, true, 3).await.unwrap();
        }
        let debrief = repo.get_debrief(session_id).await.unwrap().unwrap();
        assert_eq!(debrief.total, 1000);
        assert_eq!(debrief.rating, "Lead Investigator");
        assert_eq!(debrief.puzzles.len(), 3);
        assert_eq!(debrief.time_bonus, 100);
    }
}
