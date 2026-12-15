export class ApiClientError extends Error {
  constructor(
    message: string,
    public code: string,
    public status: number,
  ) {
    super(message);
  }
}

interface Options {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  form?: FormData;
  signal?: AbortSignal;
}

/** Typed fetch wrapper for the app's `{ ok, data | error }` API envelope. */
export async function api<T>(url: string, { method = "GET", body, form, signal }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      signal,
      credentials: "same-origin",
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiClientError("Network error. Check your connection and try again.", "network", 0);
  }
  let payload: { ok: boolean; data?: T; error?: { message: string; code: string } } | null = null;
  try {
    payload = await res.json();
  } catch {
    throw new ApiClientError("The server returned an unexpected response.", "bad_response", res.status);
  }
  if (!payload || !payload.ok) {
    const code = payload?.error?.code ?? "error";
    if (res.status === 401 && typeof window !== "undefined") window.location.href = "/builder";
    throw new ApiClientError(payload?.error?.message ?? "Something went wrong.", code, res.status);
  }
  return payload.data as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export function formatDate(value: string | Date): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export function timeAgo(value: string | Date): string {
  const s = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return formatDate(value);
}

export function downloadText(filename: string, text: string, type = "text/markdown") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
