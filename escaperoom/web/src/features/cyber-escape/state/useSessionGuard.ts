"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { isSessionLost, errorMessage } from "../api/client";
import { getSession } from "../api/endpoints";
import type { Session } from "../api/schemas";

export type SessionGuardState =
  | { phase: "loading" }
  | { phase: "ready"; session: Session }
  | { phase: "redirecting" }
  | { phase: "error"; message: string };

/**
 * Resolves the guest session from the backend before a screen renders.
 * A 401 sends the operative back to the boot screen; other failures are shown
 * as a real error instead of being treated as "no session".
 */
export function useSessionGuard(): SessionGuardState {
  const router = useRouter();
  const [state, setState] = useState<SessionGuardState>({ phase: "loading" });

  useEffect(() => {
    let active = true;

    getSession()
      .then((session) => {
        if (active) {
          setState({ phase: "ready", session });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        if (isSessionLost(error)) {
          setState({ phase: "redirecting" });
          router.replace("/cyber-escape?session=missing");
          return;
        }
        setState({ phase: "error", message: errorMessage(error) });
      });

    return () => {
      active = false;
    };
  }, [router]);

  return state;
}

export function progressFor(session: Session, slug: string) {
  return session.progress.find((entry) => entry.slug === slug);
}

export function nextMissionHref(session: Session): string {
  const active = session.progress.find((entry) => entry.state === "active");
  if (active) {
    return `/cyber-escape/mission/${active.slug}`;
  }
  const solved = session.progress.find((entry) => entry.state === "solved");
  if (solved) {
    return `/cyber-escape/mission/${solved.slug}`;
  }
  return "/cyber-escape/mission";
}
