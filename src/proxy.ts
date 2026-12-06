import { NextResponse, type NextRequest } from "next/server";

const SESSION_COOKIE = "pakka_session";

/**
 * Optimistic routing only (cookie presence). Real authentication happens in
 * requireUser() / getCurrentUser(), which verify the token and re-read the user.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);

  const isApp = pathname === "/app" || pathname.startsWith("/app/");
  if (isApp && !hasSession) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // requireUser() sends stale sessions (expired token, removed user) to /login?reauth=1;
  // let those through instead of bouncing back to /app in a loop.
  const isAuthPage = pathname === "/login" || pathname === "/signup";
  if (isAuthPage && hasSession && !searchParams.has("reauth")) {
    return NextResponse.redirect(new URL("/app", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/app", "/app/:path*", "/login", "/signup"],
};
