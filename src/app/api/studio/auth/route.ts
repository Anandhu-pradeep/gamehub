import { NextRequest, NextResponse } from "next/server";
import {
  checkLoginRateLimit,
  clearFailedLoginAttempts,
  createStudioSessionToken,
  getClientIp,
  isStudioConfigured,
  isStudioRequestAuthenticated,
  recordFailedLoginAttempt,
  STUDIO_COOKIE_NAME,
  verifyAdminPassword,
} from "@/lib/studio-auth";

export async function GET() {
  const authenticated = await isStudioRequestAuthenticated();
  return NextResponse.json({
    authenticated,
    configured: isStudioConfigured(),
  });
}

export async function POST(req: NextRequest) {
  if (!isStudioConfigured()) {
    return NextResponse.json(
      {
        error:
          "Studio admin password is not configured on the server. Set STUDIO_ADMIN_PASSWORD in environment variables.",
      },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Try again in ${limit.retryAfterSeconds} seconds.`,
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  let body: { password?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const password = typeof body.password === "string" ? body.password : "";
  if (!password) {
    return NextResponse.json(
      { error: "Administrator password is required." },
      { status: 400 }
    );
  }

  if (!verifyAdminPassword(password)) {
    recordFailedLoginAttempt(ip);
    const updated = checkLoginRateLimit(ip);
    return NextResponse.json(
      {
        error:
          updated.remaining > 0
            ? `Invalid administrator password. ${updated.remaining} attempt(s) remaining.`
            : `Too many failed attempts. Locked for ${updated.retryAfterSeconds} seconds.`,
      },
      { status: updated.allowed ? 401 : 429 }
    );
  }

  clearFailedLoginAttempts(ip);
  const token = createStudioSessionToken();
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.nextUrl.protocol === "https:";

  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(STUDIO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 4 * 60 * 60,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false });
  response.cookies.set(STUDIO_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
