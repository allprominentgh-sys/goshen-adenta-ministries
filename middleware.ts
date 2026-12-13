
import { NextRequest, NextResponse } from "next/server";
import { readAdminSession } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/admin/login",
  "/admin/setup",
  "/media/login",
  "/api/admin/first-login",
];

const MEDIA_API_PATHS = [
  "/api/admin/podcast",
  "/api/admin/gallery",
  "/api/admin/scripture",
  "/api/media/livestream",
];

const PRIVILEGED_ROLES = ["super_admin", "administrator"];

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  if (
    PUBLIC_PATHS.includes(path) ||
    path.startsWith("/api/admin/login") ||
    path.startsWith("/api/admin/bootstrap")
  ) {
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
      : "/admin/login";

    const url = new URL(loginPath, request.url);
    url.searchParams.set("next", path);

    return NextResponse.redirect(url);
  }

  const role = session.role;

  // Pastor workspace
  const pastorArea =
    path === "/pastor" ||
    path.startsWith("/pastor/") ||
    path.startsWith("/api/pastor/");

  if (pastorArea && !["pastor", "super_admin"].includes(role)) {
    if (path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Not authorised." },
        { status: 403 }
      );
    }

    return NextResponse.redirect(
      new URL(
        role === "media" ? "/media" : "/administration",
        request.url
      )
    );
  }

  // Church Administration dashboard
  const administrationArea =
    path === "/administration" ||
    path.startsWith("/administration/");

  if (
    administrationArea &&
    !["administrator", "super_admin"].includes(role)
  ) {
    if (path.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Not authorised for Church Administration." },
        { status: 403 }
      );
    }

    return NextResponse.redirect(
      new URL(
        role === "media" ? "/media" : "/admin",
        request.url
      )
    );
  }

  // Super Admin main dashboard
  if (path === "/admin" && role !== "super_admin") {
    return NextResponse.redirect(
      new URL(
        role === "media" ? "/media" : "/administration",
        request.url
      )
    );
  }

  // Media workspace
  const mediaPage =
    path === "/media" ||
    path.startsWith("/media/");

  if (
    mediaPage &&
    role !== "media" &&
    !PRIVILEGED_ROLES.includes(role) &&
    role !== "pastor"
  ) {
    return NextResponse.redirect(
      new URL("/administration", request.url)
    );
  }

  // Existing administration module routes under /admin/*
  const adminModuleArea =
    path.startsWith("/admin/") &&
    path !== "/admin/login" &&
    path !== "/admin/setup";

  if (
    adminModuleArea &&
    !["administrator", "super_admin"].includes(role)
  ) {
    return NextResponse.redirect(
      new URL(
        role === "media" ? "/media" : "/pastor",
        request.url
      )
    );
  }

  // Media API restrictions
  const adminApi = path.startsWith("/api/admin/");

  if (
    adminApi &&
    role === "media" &&
    !MEDIA_API_PATHS.includes(path)
  ) {
    return NextResponse.json(
      {
        error:
          "This action is not available to the Media Department.",
      },
      { status: 403 }
    );
  }

  // Media APIs
  if (
    path.startsWith("/api/media/") &&
    role !== "media" &&
    !PRIVILEGED_ROLES.includes(role)
  ) {
    return NextResponse.json(
      { error: "Not authorised." },
      { status: 403 }
    );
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
    "/api/pastor/:path*",
  ],
};
