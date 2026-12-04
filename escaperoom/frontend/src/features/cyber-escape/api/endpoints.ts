import { request } from "./client";
import {
  attemptSchema,
  countdownSchema,
  debriefSchema,
  hintSchema,
  puzzleSchema,
  sessionSchema,
  type AttemptResult,
  type BreachTrailSubmission,
  type CountdownState,
  type Debrief,
  type HintResult,
  type InterceptedNoteSubmission,
  type Puzzle,
  type Session,
} from "./schemas";

export function createSession(): Promise<Session> {
  return request("/v1/sessions", { method: "POST" }).then((data) =>
    sessionSchema.parse(data),
  );
}

export function getSession(): Promise<Session> {
  return request("/v1/session").then((data) => sessionSchema.parse(data));
}

export function restartSession(): Promise<Session> {
  return request("/v1/session/restart", { method: "POST" }).then((data) =>
    sessionSchema.parse(data),
  );
}

export function getPuzzle(slug: string): Promise<Puzzle> {
  return request(`/v1/puzzles/${encodeURIComponent(slug)}`).then((data) =>
    puzzleSchema.parse(data),
  );
}

export function submitBreachTrail(
  payload: BreachTrailSubmission,
): Promise<AttemptResult> {
  return request("/v1/puzzles/breach-trail/attempts", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => attemptSchema.parse(data));
}

export function submitInterceptedNote(
  payload: InterceptedNoteSubmission,
): Promise<AttemptResult> {
  return request("/v1/puzzles/intercepted-note/attempts", {
    method: "POST",
    body: JSON.stringify(payload),
  }).then((data) => attemptSchema.parse(data));
}

export function getCountdownTerminal(): Promise<CountdownState> {
  return request("/v1/puzzles/stop-the-countdown/terminal").then((data) =>
    countdownSchema.parse(data),
  );
}

export function sendCountdownCommand(command: string): Promise<CountdownState> {
  return request("/v1/puzzles/stop-the-countdown/commands", {
    method: "POST",
    body: JSON.stringify({ command }),
  }).then((data) => countdownSchema.parse(data));
}

export function revealHint(slug: string, tier: number): Promise<HintResult> {
  return request(`/v1/puzzles/${encodeURIComponent(slug)}/hints`, {
    method: "POST",
    body: JSON.stringify({ tier }),
  }).then((data) => hintSchema.parse(data));
}

export function getDebrief(): Promise<Debrief> {
  return request("/v1/debrief").then((data) => debriefSchema.parse(data));
}
