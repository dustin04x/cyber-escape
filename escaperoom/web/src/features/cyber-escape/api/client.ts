const API_BASE = "/api/cyber";

export class ApiError extends Error {
  readonly status: number;
  readonly requestId?: string;
  readonly detail?: string;

  constructor(message: string, status: number, requestId?: string, detail?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.requestId = requestId;
    this.detail = detail;
  }
}

function messageFromBody(body: unknown, status: number): string {
  if (typeof body === "string" && body.trim()) {
    return body.trim();
  }
  if (body && typeof body === "object") {
    const envelope = body as {
      error?: { message?: unknown; code?: unknown };
      message?: unknown;
    };
    if (typeof envelope.error?.message === "string") {
      return envelope.error.message;
    }
    if (typeof envelope.message === "string") {
      return envelope.message;
    }
  }
  return `Request failed with HTTP ${status}`;
}

export async function request<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      credentials: "include",
      cache: "no-store",
    });
  } catch (error) {
    throw new ApiError(
      "Network uplink failed. The Rust command service could not be reached.",
      0,
      undefined,
      error instanceof Error ? error.message : undefined,
    );
  }

  const raw = await response.text();
  let body: unknown = null;
  if (raw) {
    try {
      body = JSON.parse(raw) as unknown;
    } catch {
      body = raw;
    }
  }

  if (!response.ok) {
    throw new ApiError(
      messageFromBody(body, response.status),
      response.status,
      response.headers.get("x-request-id") ?? undefined,
      typeof body === "string" ? body : undefined,
    );
  }

  return body as T;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return "An unexpected error occurred.";
}

export function isSessionLost(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
