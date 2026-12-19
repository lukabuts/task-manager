import { NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, TOKEN_COOKIE } from "@/i18n/config";
import { getClientForwardHeaders, LARAVEL_API_URL } from "@/lib/server-api";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const res = await fetch(`${LARAVEL_API_URL}/api/v1/auth/register`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...getClientForwardHeaders(request.headers),
      },
      body: JSON.stringify(body),
    });

    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }

    const response = NextResponse.json(
      {
        user: data.user,
        pending_invitations_count: data.pending_invitations_count ?? 0,
      },
      { status: 201 }
    );

    const isProd = process.env.NODE_ENV === "production";
    response.cookies.set(TOKEN_COOKIE, data.token, {
      httpOnly: true,
      secure: isProd,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    if (data.user?.locale) {
      response.cookies.set(LOCALE_COOKIE, data.user.locale, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }

    return response;
  } catch {
    return NextResponse.json(
      { message: "Unable to connect to authentication service." },
      { status: 503 }
    );
  }
}
