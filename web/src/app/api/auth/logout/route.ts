import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/i18n/config";
import { getClientForwardHeaders, LARAVEL_API_URL } from "@/lib/server-api";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value;

  if (token) {
    try {
      await fetch(`${LARAVEL_API_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          ...getClientForwardHeaders(request.headers),
        },
      });
    } catch {
      // Clear cookie even if backend is temporarily unreachable
    }
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(TOKEN_COOKIE, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
    sameSite: "lax",
  });
  return response;
}
