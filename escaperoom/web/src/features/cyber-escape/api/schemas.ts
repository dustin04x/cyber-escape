import { z } from "zod";

export const progressStateSchema = z.enum(["locked", "active", "solved"]);

export const sessionProgressSchema = z.object({
  slug: z.string(),
  position: z.number().int().positive(),
  category: z.string(),
  state: progressStateSchema,
  wrong_attempts: z.number().int().nonnegative(),
  awarded_points: z.number().int().nonnegative(),
  hints_used: z.array(z.number().int().min(1).max(3)),
  hint_penalty: z.number().int().nonnegative(),
});

export const sessionSchema = z.object({
  status: z.string(),
  mission: z.object({
    slug: z.string(),
    title: z.string(),
  }),
  progress: z.array(sessionProgressSchema),
  started_at: z.string(),
  completed_at: z.string().nullable(),
});

export const hintMetaSchema = z.object({
  tier: z.number().int().min(1).max(3),
  cost: z.number().int().nonnegative(),
  revealed: z.boolean(),
});

export const puzzleSchema = z.object({
  slug: z.string(),
  state: progressStateSchema,
  solved: z.boolean(),
  wrong_attempts: z.number().int().nonnegative(),
  evidence: z.string(),
  source_lines: z.array(z.string()).optional(),
  transcript: z.string().optional(),
  hints: z.array(hintMetaSchema),
});

export const attemptSchema = z.object({
  correct: z.boolean(),
  matched: z.number().int().nonnegative(),
  total: z.number().int().positive(),
  points_awarded: z.number().int().optional(),
  state: progressStateSchema,
  next_puzzle: z.string().optional(),
  mission_completed: z.boolean(),
  total_score: z.number().int().optional(),
});

export const hintSchema = z.object({
  tier: z.number().int().min(1).max(3),
  cost: z.number().int().nonnegative(),
  text: z.string(),
  charged: z.boolean(),
  hints_used: z.array(z.number().int().min(1).max(3)),
});

export const debriefPuzzleSchema = z.object({
  slug: z.string(),
  position: z.number().int().positive(),
  category: z.string(),
  state: z.string(),
  wrong_attempts: z.number().int().nonnegative(),
  awarded_points: z.number().int().nonnegative(),
  hints_used: z.array(z.number().int().min(1).max(4)),
  hint_penalty: z.number().int().nonnegative(),
  solved_at: z.string().nullable(),
});

export const debriefSchema = z.object({
  status: z.string(),
  started_at: z.string(),
  completed_at: z.string().nullable(),
  total: z.number().int(),
  rating: z.string(),
  time_bonus: z.number().int(),
  wrong_attempts: z.number().int().nonnegative(),
  hint_penalty: z.number().int().nonnegative(),
  completed_puzzles: z.number().int().nonnegative(),
  puzzles: z.array(debriefPuzzleSchema),
});

export type Session = z.infer<typeof sessionSchema>;
export type SessionProgress = z.infer<typeof sessionProgressSchema>;
export type Puzzle = z.infer<typeof puzzleSchema>;
export type PuzzleHint = z.infer<typeof hintMetaSchema>;
export type AttemptResult = z.infer<typeof attemptSchema>;
export type HintResult = z.infer<typeof hintSchema>;
export type Debrief = z.infer<typeof debriefSchema>;
export type DebriefPuzzle = z.infer<typeof debriefPuzzleSchema>;

export type BreachTrailSubmission = {
  attacker_ip: string;
  compromised_account: string;
  first_access_line: number;
};

export type InterceptedNoteSubmission = {
  cipher: string;
  passphrase: string;
};

export const countdownSchema = z.object({
  stage: z.number().int().min(1).max(4),
  status: z.enum(["running", "saved", "destroyed"]),
  remaining_seconds: z.number().int().nonnegative(),
  elapsed_seconds: z.number().int().nonnegative(),
  started_at: z.string(),
  penalties_seconds: z.number().int().nonnegative(),
  penalty_count: z.number().int().nonnegative(),
  attacker_blocked: z.boolean(),
  process_alive: z.boolean(),
  cron_removed: z.boolean(),
  restart_seconds: z.number().int().nonnegative().nullable(),
  hints_used: z.array(z.number().int().min(1).max(4)),
  accepted: z.boolean(),
  output: z.array(z.string()),
  z3r0: z.string().nullable(),
  lesson: z.string().nullable(),
  clear: z.boolean(),
  solved: z.boolean(),
  destroyed: z.boolean(),
  points_awarded: z.number().int().nullable(),
  total_score: z.number().int().nullable(),
  incident_report: z.array(z.string()),
});

export type CountdownState = z.infer<typeof countdownSchema>;
