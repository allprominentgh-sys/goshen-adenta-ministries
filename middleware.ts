import { NextRequest, NextResponse } from "next/server";
import { readAdminSession } from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin/login" || path === "/admin/setup" || path.startsWith("/api/admin/login") || path.startsWith("/api/admin/bootstrap")) {
    return NextResponse.next();
  }
  const token = request.cookies.get("goshen_admin_session")?.value;
  const session = await readAdminSession(token);
  if (!session) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const login = new URL("/admin/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
