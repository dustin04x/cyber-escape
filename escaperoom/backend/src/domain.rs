#![allow(dead_code)]
// Pure scoring rules from docs/game-design.md. No I/O.

pub fn puzzle_points(wrong_attempts: u32, revealed_hint_cost: u32) -> i32 {
    let attempt_penalty = (wrong_attempts.min(10) as i32) * 10;
    300 - attempt_penalty - revealed_hint_cost as i32
}

pub fn hint_cost(tier: u32) -> i32 {
    match tier {
        1 => 15,
        2 => 30,
        3 => 60,
        _ => 0,
    }
}

pub fn hint_penalty(revealed_mask: u32) -> i32 {
    (1..=3)
        .filter(|tier| revealed_mask & (1 << (tier - 1)) != 0)
        .map(hint_cost)
        .sum()
}

pub fn hints_used(revealed_mask: u32) -> Vec<u32> {
    (1..=3)
        .filter(|tier| revealed_mask & (1 << (tier - 1)) != 0)
        .collect()
}

pub fn time_bonus(elapsed_seconds: i64) -> i32 {
    // Full bonus at <= 15 minutes, zero at >= 60 minutes.
    let full = 900i64;
    let zero = 3600i64;
    if elapsed_seconds <= full {
        return 100;
    }
    if elapsed_seconds >= zero {
        return 0;
    }
    let numerator = zero - elapsed_seconds;
    let denominator = zero - full;
    ((100 * numerator) / denominator) as i32
}

pub fn rating(total: i32) -> &'static str {
    if total >= 850 {
        "Lead Investigator"
    } else if total >= 650 {
        "Senior Analyst"
    } else if total >= 450 {
        "Analyst"
    } else {
        "Trainee"
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn puzzle_points_maximum() {
        assert_eq!(puzzle_points(0, 0), 300);
    }

    #[test]
    fn puzzle_points_minimum() {
        assert_eq!(puzzle_points(10, 105), 95);
    }

    #[test]
    fn attempt_penalty_caps_at_ten() {
        assert_eq!(puzzle_points(100, 0), 200);
    }

    #[test]
    fn hint_costs_and_mask_penalty() {
        assert_eq!(hint_cost(1), 15);
        assert_eq!(hint_cost(2), 30);
        assert_eq!(hint_cost(3), 60);
        assert_eq!(hint_penalty(0), 0);
        assert_eq!(hint_penalty(1), 15);
        assert_eq!(hint_penalty(0b011), 45);
        assert_eq!(hint_penalty(0b111), 105);
        assert_eq!(hints_used(0b101), vec![1, 3]);
    }

    #[test]
    fn time_bonus_boundaries() {
        assert_eq!(time_bonus(0), 100);
        assert_eq!(time_bonus(900), 100);
        assert_eq!(time_bonus(3600), 0);
        assert_eq!(time_bonus(5000), 0);
    }

    #[test]
    fn rating_thresholds() {
        assert_eq!(rating(900), "Lead Investigator");
        assert_eq!(rating(700), "Senior Analyst");
        assert_eq!(rating(500), "Analyst");
        assert_eq!(rating(100), "Trainee");
    }
}
