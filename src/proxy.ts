import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/admin"];
const AUTH_PAGES = ["/login", "/register"];
export const SESSION_COOKIE = "ls_session";

function matches(pathname: string, base: string) {
  return pathname === base || pathname.startsWith(`${base}/`);
}

// Next.js 16 renamed middleware.ts to proxy.ts. This runs before the page is
// rendered, so an unauthenticated visitor never reaches a dashboard render.
// It only checks that a session cookie exists; the real check (is this token
// valid, is it expired) happens in the page against the database.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE);

  if (PROTECTED.some((base) => matches(pathname, base)) && !hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (AUTH_PAGES.includes(pathname) && hasSessionCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
