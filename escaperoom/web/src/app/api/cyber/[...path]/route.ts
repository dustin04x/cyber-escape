import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  COOKIE_NAME,
  decodeSessionCookie,
  encodeSessionCookie,
  freshSession,
  getCountdownState,
  getDebrief,
  puzzleDto,
  revealHint,
  runCountdownCommand,
  sessionDto,
  submitBreachTrail,
  submitInterceptedNote,
} from "../../../../features/cyber-escape/server/engine";

export const dynamic = "force-dynamic";

function jsonResponse(
  body: unknown,
  status = 200,
  sessionCookie?: string,
  isHttps = false,
): NextResponse {
  const res = NextResponse.json(body, {
    status,
    headers: { "cache-control": "no-store" },
  });
  if (sessionCookie) {
    res.cookies.set(COOKIE_NAME, sessionCookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/api/cyber",
      maxAge: 7200,
    });
  }
  return res;
}

async function proxyToRust(req: Request, pathSegments: string[]): Promise<Response> {
  const base = process.env.CYBER_API_URL!.replace(/\/+$/, "");
  const url = new URL(req.url);
  const target = `${base}/${pathSegments.join("/")}${url.search}`;
  const headers = new Headers();
  const cookie = req.headers.get("cookie");
  if (cookie) headers.set("cookie", cookie);
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  const origin = req.headers.get("origin");
  if (origin) headers.set("origin", origin);

  const upstream = await fetch(target, {
    method: req.method,
    headers,
    body: req.method === "GET" || req.method === "HEAD" ? undefined : await req.text(),
    cache: "no-store",
  });

  const outHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) outHeaders.set("content-type", upstreamType);
  const setCookie = upstream.headers.get("set-cookie");
  if (setCookie) outHeaders.set("set-cookie", setCookie);
  outHeaders.set("cache-control", "no-store");

  return new Response(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: outHeaders,
  });
}

async function handle(req: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  if (process.env.CYBER_API_URL) {
    return proxyToRust(req, path);
  }

  const route = path.join("/");
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.url.startsWith("https://");
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(COOKIE_NAME)?.value;

  if (req.method === "POST" && route === "v1/sessions") {
    const existing = decodeSessionCookie(rawToken);
    if (existing) {
      return jsonResponse(sessionDto(existing), 200);
    }
    const created = freshSession();
    return jsonResponse(sessionDto(created), 201, encodeSessionCookie(created), isHttps);
  }

  const session = decodeSessionCookie(rawToken);
  if (!session) {
    return jsonResponse(
      { error: { code: "unauthorized", message: "No active session." } },
      401,
    );
  }

  if (req.method === "GET" && route === "v1/session") {
    return jsonResponse(sessionDto(session), 200);
  }

  if (req.method === "POST" && route === "v1/session/restart") {
    const restarted = freshSession();
    return jsonResponse(sessionDto(restarted), 200, encodeSessionCookie(restarted), isHttps);
  }

  if (req.method === "GET" && route === "v1/debrief") {
    const res = getDebrief(session);
    return jsonResponse(res.body, res.status);
  }

  if (req.method === "GET" && route === "v1/puzzles/stop-the-countdown/terminal") {
    const res = getCountdownState(session);
    return jsonResponse(res.body, res.status, res.status === 200 ? encodeSessionCookie(session) : undefined, isHttps);
  }

  if (req.method === "POST" && route === "v1/puzzles/stop-the-countdown/commands") {
    const body = (await req.json().catch(() => ({}))) as { command?: unknown };
    const command = typeof body.command === "string" ? body.command : "";
    const res = runCountdownCommand(session, command);
    return jsonResponse(res.body, res.status, encodeSessionCookie(session), isHttps);
  }

  if (req.method === "GET" && path.length === 3 && path[0] === "v1" && path[1] === "puzzles") {
    const slug = path[2]!;
    const puzzle = session.puzzles.find((p) => p.slug === slug);
    if (!puzzle) {
      return jsonResponse({ error: { code: "not_found", message: "Puzzle not found." } }, 404);
    }
    if (puzzle.state === "locked") {
      return jsonResponse({ error: { code: "puzzle_locked", message: "Puzzle is locked." } }, 403);
    }
    return jsonResponse(puzzleDto(puzzle), 200);
  }

  if (req.method === "POST" && route === "v1/puzzles/breach-trail/attempts") {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const res = submitBreachTrail(session, body);
    return jsonResponse(res.body, res.status, encodeSessionCookie(session), isHttps);
  }

  if (req.method === "POST" && route === "v1/puzzles/intercepted-note/attempts") {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const res = submitInterceptedNote(session, body);
    return jsonResponse(res.body, res.status, encodeSessionCookie(session), isHttps);
  }

  if (req.method === "POST" && path.length === 4 && path[0] === "v1" && path[1] === "puzzles" && path[3] === "hints") {
    const slug = path[2]!;
    const body = (await req.json().catch(() => ({}))) as { tier?: unknown };
    const tier = typeof body.tier === "number" ? body.tier : Number(body.tier);
    const res = revealHint(session, slug, tier);
    return jsonResponse(res.body, res.status, res.status === 200 ? encodeSessionCookie(session) : undefined, isHttps);
  }

  return jsonResponse({ error: { code: "not_found", message: "Unknown endpoint." } }, 404);
}

export async function GET(req: Request, context: { params: Promise<{ path: string[] }> }) {
  return handle(req, context);
}

export async function POST(req: Request, context: { params: Promise<{ path: string[] }> }) {
  return handle(req, context);
}
