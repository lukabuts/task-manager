import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "@/i18n/config";

export const LARAVEL_API_URL =
  process.env.LARAVEL_API_URL || "http://127.0.0.1:8001";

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
