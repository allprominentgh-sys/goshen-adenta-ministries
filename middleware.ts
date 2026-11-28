import { NextRequest, NextResponse } from "next/server";
import { readAdminSession } from "@/lib/auth";

const PUBLIC_PATHS = ["/admin/login", "/admin/setup", "/media/login"];
const MEDIA_API_PATHS = ["/api/admin/gallery", "/api/admin/scripture", "/api/media/livestream"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PUBLIC_PATHS.includes(path) || path.startsWith("/api/admin/login") || path.startsWith("/api/admin/bootstrap")) return NextResponse.next();
  const session = await readAdminSession(request.cookies.get("goshen_admin_session")?.value);
  if (!session) {
    if (path.startsWith("/api/")) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    const login = new URL(path.startsWith("/media") ? "/media/login" : "/admin/login", request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }
  const mediaPage = path === "/media" || path.startsWith("/media/");
  const adminPage = path === "/admin" || path.startsWith("/admin/");
  const adminApi = path.startsWith("/api/admin/");
  const privileged = ["super_admin", "administrator"];
  if (mediaPage && session.role !== "media" && !privileged.includes(session.role)) return NextResponse.redirect(new URL("/admin", request.url));
  if (adminPage && session.role === "media") return NextResponse.redirect(new URL("/media", request.url));
  if (adminApi && session.role === "media" && !MEDIA_API_PATHS.includes(path)) return NextResponse.json({ error: "This action is not available to the Media Department." }, { status: 403 });
  if (path.startsWith("/api/media/") && session.role !== "media" && !privileged.includes(session.role)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*", "/media/:path*", "/api/media/:path*"] };
