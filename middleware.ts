import { NextRequest, NextResponse } from "next/server";
import { readAdminSession } from "@/lib/auth";
import { readMemberSession } from "@/lib/member-auth";

const PUBLIC_PATHS = [
  "/admin/login",
  "/admin/setup",
  "/administration/login",
  "/media/login",
  "/member/login",
  "/api/member/register",
  "/api/member/login",
  "/api/member/logout",
  "/api/admin/first-login",
  "/staff/first-login",
];

const MEDIA_API_PATHS = [
  "/api/admin/podcast",
  "/api/admin/gallery",
  "/api/admin/program-banners",
  "/api/admin/scripture",
  "/api/media/livestream",
];

const MEDIA_VIEW_ROLES = ["media", "super_admin"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (
    PUBLIC_PATHS.includes(path) ||
    path.startsWith("/api/admin/login") ||
    path.startsWith("/api/admin/bootstrap") ||
    path.startsWith("/api/admin/bootstrap/")
  ) {
    return NextResponse.next();
  }

  const memberArea = path === "/member" || path.startsWith("/member/") || path.startsWith("/api/member/");
  if (memberArea) {
    if (PUBLIC_PATHS.includes(path)) return NextResponse.next();
    const memberSession = await readMemberSession(request.cookies.get("goshen_member_session")?.value);
    if (!memberSession) {
      if (path.startsWith("/api/")) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
      return NextResponse.redirect(new URL("/member/login", request.url));
    }
    return NextResponse.next();
  }

  const session = await readAdminSession(
    request.cookies.get("goshen_admin_session")?.value
  );

  if (!session) {
    if (path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const loginPath = path.startsWith("/media")
      ? "/media/login"
      : path.startsWith("/administration")
        ? "/administration/login"
        : "/admin/login";

    const url = new URL(loginPath, request.url);
    url.searchParams.set("next", path);
    return NextResponse.redirect(url);
  }

  const role = session.role;

  const pastorArea =
    path === "/pastor" ||
    path.startsWith("/pastor/") ||
    path.startsWith("/api/pastor/");

  if (pastorArea && !["pastor", "super_admin"].includes(role)) {
    if (path.startsWith("/api/")) {
      return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    }
    return NextResponse.redirect(new URL(
      role === "media" ? "/media" : "/administration",
      request.url
    ));
  }

  const administrationArea =
    path === "/administration" || path.startsWith("/administration/");

  if (administrationArea && !["administrator", "super_admin"].includes(role)) {
    if (path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Not authorised for Church Administration." },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL(
      role === "media" ? "/media" : "/admin",
      request.url
    ));
  }

  if (path === "/admin" && role !== "super_admin") {
    return NextResponse.redirect(new URL(
      role === "media" ? "/media" : "/administration",
      request.url
    ));
  }

  const mediaPage = path === "/media" || path.startsWith("/media/");
  if (mediaPage && !MEDIA_VIEW_ROLES.includes(role)) {
    return NextResponse.redirect(new URL("/administration", request.url));
  }

  const adminModuleArea =
    path.startsWith("/admin/") &&
    path !== "/admin/login" &&
    path !== "/admin/setup";

  if (adminModuleArea && role !== "super_admin") {
    return NextResponse.redirect(new URL(
      role === "media" ? "/media" : role === "pastor" ? "/pastor" : "/administration",
      request.url
    ));
  }

  const adminApi = path.startsWith("/api/admin/");
  const sharedAdminApi = [
    "/api/admin/login",
    "/api/admin/logout",
    "/api/admin/bootstrap",
    "/api/admin/first-login",
  ].includes(path);

  if (adminApi && !sharedAdminApi && MEDIA_API_PATHS.includes(path) && !MEDIA_VIEW_ROLES.includes(role)) {
    return NextResponse.json({ error: "This action is reserved for the Media Department." }, { status: 403 });
  }

  if (adminApi && !sharedAdminApi && !MEDIA_API_PATHS.includes(path) && role !== "super_admin") {
    return NextResponse.json({ error: "Super Admin access is required for this action." }, { status: 403 });
  }

  const mediaApi = path.startsWith("/api/media/");
  if (mediaApi && !MEDIA_VIEW_ROLES.includes(role)) {
    return NextResponse.json({ error: "Not authorised." }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/administration/:path*",
    "/api/admin/:path*",
    "/media/:path*",
    "/api/media/:path*",
    "/pastor/:path*",
    "/member/:path*",
    "/api/member/:path*",
    "/api/pastor/:path*",
  ],
};
