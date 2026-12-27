import { NextRequest, NextResponse } from "next/server";
import { readAdminSession, adminCookieName } from "@/lib/auth";
import { readMemberSession, memberCookieName } from "@/lib/member-auth";
import {
  adminActivityCookieName, memberActivityCookieName,
  ADMIN_IDLE_TIMEOUT_SECONDS, MEMBER_IDLE_TIMEOUT_SECONDS,
  createActivityToken, isActivityTokenValid,
} from "@/lib/session-activity";

const PUBLIC_PATHS = [
  "/admin/login", "/admin/setup", "/administration/login", "/pastor/login",
  "/media/login", "/member/login", "/member/forgot-password", "/member/reset-password",
  "/api/member/forgot-password", "/api/member/reset-password",
  "/api/admin/login", "/api/administration/login",
  "/api/pastor/login", "/api/media/login", "/api/member/register", "/api/member/login",
  "/api/member/logout", "/api/admin/first-login", "/staff/first-login",
];
const MEDIA_API_PATHS = [
  "/api/admin/podcast", "/api/admin/gallery", "/api/admin/program-banners",
  "/api/admin/scripture", "/api/media/livestream",
];
const MEDIA_VIEW_ROLES = ["media", "super_admin"];

function expireCookies(response: NextResponse, names: string[]) {
  for (const name of names) response.cookies.set(name, "", {
    httpOnly: true, secure: process.env.NODE_ENV === "production",
    sameSite: "lax", path: "/", maxAge: 0,
  });
  return response;
}

function timeoutResponse(request: NextRequest, isApi: boolean, names: string[]) {
  if (isApi) return expireCookies(NextResponse.json(
    { error: "Your session ended after inactivity. Please sign in again.", code: "SESSION_IDLE_TIMEOUT" },
    { status: 401 }
  ), names);
  const login = request.nextUrl.pathname.startsWith("/member") ? "/member/login" : "/admin/login";
  const url = new URL(login, request.url);
  url.searchParams.set("reason", "timeout");
  return expireCookies(NextResponse.redirect(url), names);
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (PUBLIC_PATHS.includes(path) || path.startsWith("/api/admin/bootstrap")) return NextResponse.next();

  const isApi = path.startsWith("/api/");
  const memberArea = path === "/member" || path.startsWith("/member/") || path.startsWith("/api/member/");
  if (memberArea) {
    const memberSession = await readMemberSession(request.cookies.get(memberCookieName)?.value);
    if (!memberSession) {
      if (isApi) return expireCookies(NextResponse.json({ error: "Member authentication required." }, { status: 401 }), [memberCookieName, memberActivityCookieName]);
      return expireCookies(NextResponse.redirect(new URL("/member/login", request.url)), [memberCookieName, memberActivityCookieName]);
    }
    const activity = request.cookies.get(memberActivityCookieName)?.value;
    if (!(await isActivityTokenValid(activity, "member"))) {
      return timeoutResponse(request, isApi, [memberCookieName, memberActivityCookieName]);
    }
    const response = NextResponse.next();
    response.cookies.set(memberActivityCookieName, await createActivityToken("member", MEMBER_IDLE_TIMEOUT_SECONDS), {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
      path: "/", maxAge: MEMBER_IDLE_TIMEOUT_SECONDS,
    });
    return response;
  }

  const session = await readAdminSession(request.cookies.get(adminCookieName)?.value);
  if (!session) {
    if (isApi) return expireCookies(NextResponse.json({ error: "Authentication required" }, { status: 401 }), [adminCookieName, adminActivityCookieName]);
    const isAdministrationPath = path === "/administration" || path.startsWith("/administration/");
    const loginPath = isAdministrationPath ? "/administration/login" : "/admin/login";
    const url = new URL(loginPath, request.url);
    url.searchParams.set("next", path);
    return expireCookies(NextResponse.redirect(url), [adminCookieName, adminActivityCookieName]);
  }
  const activity = request.cookies.get(adminActivityCookieName)?.value;
  if (!(await isActivityTokenValid(activity, "admin"))) {
    return timeoutResponse(request, isApi, [adminCookieName, adminActivityCookieName]);
  }

  const role = session.role;
  const pastorArea = path === "/pastor" || path.startsWith("/pastor/") || path.startsWith("/api/pastor/");
  if (pastorArea && !["pastor", "super_admin"].includes(role)) {
    if (isApi) return NextResponse.json({ error: "Not authorised." }, { status: 403 });
    return NextResponse.redirect(new URL(role === "media" ? "/media" : role === "administrator" ? "/administration" : "/admin", request.url));
  }
  const administrationArea = path === "/administration" || path.startsWith("/administration/") || path.startsWith("/api/administration/");
  if (administrationArea && role !== "administrator") {
    if (isApi) return NextResponse.json({ error: "Not authorised for Church Administration." }, { status: 403 });
    return NextResponse.redirect(new URL(role === "media" ? "/media" : role === "pastor" ? "/pastor" : "/admin", request.url));
  }
  if (path === "/admin" && role !== "super_admin") return NextResponse.redirect(new URL(role === "media" ? "/media" : role === "pastor" ? "/pastor" : "/administration", request.url));
  const mediaPage = path === "/media" || path.startsWith("/media/");
  if (mediaPage && !MEDIA_VIEW_ROLES.includes(role)) return NextResponse.redirect(new URL(role === "pastor" ? "/pastor" : "/administration", request.url));
  const adminModuleArea = path.startsWith("/admin/") && path !== "/admin/login" && path !== "/admin/setup";
  if (adminModuleArea && role !== "super_admin") return NextResponse.redirect(new URL(role === "media" ? "/media" : role === "pastor" ? "/pastor" : "/administration", request.url));

  const adminApi = path.startsWith("/api/admin/");
  const sharedAdminApi = ["/api/admin/login", "/api/admin/logout", "/api/admin/bootstrap", "/api/admin/first-login"].includes(path);
  if (adminApi && !sharedAdminApi && MEDIA_API_PATHS.includes(path) && !MEDIA_VIEW_ROLES.includes(role)) return NextResponse.json({ error: "This action is reserved for the Media Department." }, { status: 403 });
  if (adminApi && !sharedAdminApi && !MEDIA_API_PATHS.includes(path) && role !== "super_admin") return NextResponse.json({ error: "Super Admin access is required for this action." }, { status: 403 });
  if (path.startsWith("/api/media/") && !MEDIA_VIEW_ROLES.includes(role)) return NextResponse.json({ error: "Not authorised." }, { status: 403 });

  const response = NextResponse.next();
  response.cookies.set(adminActivityCookieName, await createActivityToken("admin", ADMIN_IDLE_TIMEOUT_SECONDS), {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax",
    path: "/", maxAge: ADMIN_IDLE_TIMEOUT_SECONDS,
  });
  return response;
}

export const config = {
  matcher: [
    "/admin/:path*", "/administration/:path*", "/api/admin/:path*",
    "/api/administration/:path*", "/media/:path*", "/api/media/:path*",
    "/pastor/:path*", "/api/pastor/:path*", "/member/:path*", "/api/member/:path*",
  ],
};
