import { NextRequest, NextResponse } from "next/server";
import { TOKEN_COOKIE } from "@/i18n/config";
import { getClientForwardHeaders, LARAVEL_API_URL } from "@/lib/server-api";

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const { path } = await context.params;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const targetUrl = new URL(
    `${LARAVEL_API_URL}/api/v1/${path.join("/")}`
  );
  request.nextUrl.searchParams.forEach((value, key) => {
    targetUrl.searchParams.append(key, value);
  });

  const headers = new Headers();
  headers.set("Accept", "application/json");
  for (const [k, v] of Object.entries(getClientForwardHeaders(request.headers))) {
    headers.set(k, v);
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const contentType = request.headers.get("content-type");
  let body: BodyInit | undefined;

  if (!["GET", "HEAD"].includes(request.method)) {
    if (contentType?.includes("multipart/form-data")) {
      body = await request.formData();
    } else {
      if (contentType) {
        headers.set("Content-Type", contentType);
      } else {
        headers.set("Content-Type", "application/json");
      }
      const raw = await request.text();
      if (raw) body = raw;
    }
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: request.method,
      headers,
      body,
      cache: "no-store",
    });

    const responseText = await upstream.text();
    const resHeaders = new Headers();
    resHeaders.set("Content-Type", upstream.headers.get("content-type") || "application/json");
    const contentDisposition = upstream.headers.get("content-disposition");
    if (contentDisposition) {
      resHeaders.set("Content-Disposition", contentDisposition);
    }

    // If token expired/revoked on backend, clear cookie
    const nextRes = new NextResponse(responseText, {
      status: upstream.status,
      headers: resHeaders,
    });

    if (upstream.status === 401 && token) {
      nextRes.cookies.set(TOKEN_COOKIE, "", {
        httpOnly: true,
        path: "/",
        maxAge: 0,
      });
    }

    return nextRes;
  } catch {
    return NextResponse.json(
      { message: "API server unavailable." },
      { status: 503 }
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const PUT = proxy;
export const DELETE = proxy;
