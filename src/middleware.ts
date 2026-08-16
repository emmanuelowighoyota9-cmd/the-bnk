import { NextRequest, NextResponse } from "next/server";

// Public routes that never require a session.
const PUBLIC_PATHS = ["/", "/login", "/register", "/admin/login"];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin area (except its login) requires the admin session cookie.
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const admin = request.cookies.get("bnk_admin")?.value;
    if (!admin) return NextResponse.redirect(new URL("/admin/login", request.url));
    return NextResponse.next();
  }

  if (isPublic(pathname)) return NextResponse.next();

  // Everything else is the authenticated customer app.
  const session = request.cookies.get("bnk_session")?.value;
  if (!session) return NextResponse.redirect(new URL("/login", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
