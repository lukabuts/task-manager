import { cookies, headers as nextHeaders } from "next/headers";
import { TOKEN_COOKIE } from "@/i18n/config";

export const LARAVEL_API_URL =
  process.env.LARAVEL_API_URL || "http://127.0.0.1:8001";

function isLoopback(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  return clean === "127.0.0.1" || clean === "::1" || clean === "::ffff:127.0.0.1";
}

export function getClientForwardHeaders(incoming: Headers): Record<string, string> {
  const out: Record<string, string> = {};

  const cfIp = incoming.get("cf-connecting-ip")?.trim() || "";
  const trueClientIp = incoming.get("true-client-ip")?.trim() || "";
  const xffRaw = incoming.get("x-forwarded-for")?.trim() || "";
  const xRealIp = incoming.get("x-real-ip")?.trim() || "";

  let resolvedIp = "";
  if (cfIp && !isLoopback(cfIp)) {
    resolvedIp = cfIp;
  } else if (trueClientIp && !isLoopback(trueClientIp)) {
    resolvedIp = trueClientIp;
  } else if (xffRaw) {
    const candidate = xffRaw
      .split(",")
      .map((s) => s.trim())
      .find((s) => s && !isLoopback(s));
    if (candidate) resolvedIp = candidate;
  }
  if (!resolvedIp && xRealIp && !isLoopback(xRealIp)) {
    resolvedIp = xRealIp;
  }

  if (resolvedIp) {
    out["CF-Connecting-IP"] = resolvedIp;
    out["X-Real-IP"] = resolvedIp;
    out["X-Forwarded-For"] = xffRaw || resolvedIp;
  }

  const cfCountry = incoming.get("cf-ipcountry")?.trim();
  if (cfCountry) {
    out["CF-IPCountry"] = cfCountry;
  }

  const userAgent = incoming.get("user-agent")?.trim();
  if (userAgent) {
    out["User-Agent"] = userAgent;
  }

  return out;
}

export async function getServerToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(TOKEN_COOKIE)?.value || null;
}

export async function serverApiFetch<T>(
  path: string,
  options?: {
    method?: string;
    body?: unknown;
    requireAuth?: boolean;
  }
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const token = await getServerToken();
  if (options?.requireAuth !== false && !token) {
    return { ok: false, status: 401, data: null };
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  try {
    const incoming = await nextHeaders();
    Object.assign(headers, getClientForwardHeaders(incoming));
  } catch {
    // Ignore outside request context
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetch(`${LARAVEL_API_URL}/api/v1${path}`, {
      method: options?.method || "GET",
      headers,
      body: options?.body ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });

    if (!res.ok) {
      return { ok: false, status: res.status, data: null };
    }

    const data = (await res.json()) as T;
    return { ok: true, status: res.status, data };
  } catch {
    return { ok: false, status: 503, data: null };
  }
}
