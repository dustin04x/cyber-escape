use std::collections::{HashMap, VecDeque};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

/// Small, single-instance abuse limiter for authenticated attempt and hint
/// calls. Persistent game state lives in PostgreSQL; this only slows rapid
/// retries and accidental double-submits. Deployments with multiple API
/// instances need a shared limiter.
#[derive(Clone)]
pub struct AbuseLimiter {
    inner: Arc<Mutex<Buckets>>,
    attempt_limit: usize,
    hint_limit: usize,
    terminal_limit: usize,
    window: Duration,
    min_attempt_interval: Duration,
    min_terminal_interval: Duration,
}

#[derive(Default)]
struct Buckets {
    attempts: HashMap<String, VecDeque<Instant>>,
    hints: HashMap<String, VecDeque<Instant>>,
}

impl AbuseLimiter {
    pub fn production() -> Self {
        Self {
            inner: Arc::new(Mutex::new(Buckets::default())),
            attempt_limit: 30,
            hint_limit: 20,
            terminal_limit: 120,
            window: Duration::from_secs(60),
            min_attempt_interval: Duration::from_secs(2),
            min_terminal_interval: Duration::from_millis(150),
        }
    }

    pub fn disabled() -> Self {
        Self {
            inner: Arc::new(Mutex::new(Buckets::default())),
            attempt_limit: usize::MAX,
            hint_limit: usize::MAX,
            terminal_limit: usize::MAX,
            window: Duration::from_secs(60),
            min_attempt_interval: Duration::ZERO,
            min_terminal_interval: Duration::ZERO,
        }
    }

    pub fn check_attempt(&self, key: &str) -> Result<(), u64> {
        self.check(key, true, self.attempt_limit, self.min_attempt_interval)
    }

    pub fn check_hint(&self, key: &str) -> Result<(), u64> {
        self.check(key, false, self.hint_limit, Duration::ZERO)
    }

    pub fn check_terminal(&self, key: &str) -> Result<(), u64> {
        self.check(key, false, self.terminal_limit, self.min_terminal_interval)
    }

    fn check(
        &self,
        key: &str,
        attempt: bool,
        limit: usize,
        min_interval: Duration,
    ) -> Result<(), u64> {
        let Ok(mut buckets) = self.inner.lock() else {
            return Err(1);
        };
        let now = Instant::now();
        let map = if attempt {
            &mut buckets.attempts
        } else {
            &mut buckets.hints
        };
        let events = map.entry(key.to_string()).or_default();
        while events
            .front()
            .is_some_and(|instant| now.duration_since(*instant) >= self.window)
        {
            events.pop_front();
        }

        if !min_interval.is_zero() {
            if let Some(last) = events.back() {
                let elapsed = now.duration_since(*last);
                if elapsed < min_interval {
                    let wait = (min_interval - elapsed).as_secs().max(1);
                    return Err(wait);
                }
            }
        }

        if events.len() >= limit {
            let retry = events
                .front()
                .map(|instant| {
                    self.window
                        .saturating_sub(now.duration_since(*instant))
                        .as_secs()
                        .max(1)
                })
                .unwrap_or(1);
            return Err(retry);
        }

        events.push_back(now);
        if events.is_empty() {
            map.remove(key);
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rapid_attempts_are_paced() {
        let limiter = AbuseLimiter::production();
        assert!(limiter.check_attempt("session-a:breach-trail").is_ok());
        assert!(limiter.check_attempt("session-a:breach-trail").is_err());
        assert!(limiter.check_attempt("session-b:breach-trail").is_ok());
    }

    #[test]
    fn disabled_limiter_allows_repeated_checks() {
        let limiter = AbuseLimiter::disabled();
        for _ in 0..10 {
            assert!(limiter.check_attempt("session-a:breach-trail").is_ok());
        }
    }
}
