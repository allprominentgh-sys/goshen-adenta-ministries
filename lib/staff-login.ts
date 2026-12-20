import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { adminCookieName, createAdminSession } from "@/lib/auth";
import { adminActivityCookieName, ADMIN_IDLE_TIMEOUT_SECONDS, createActivityToken } from "@/lib/session-activity";

export type StaffRole = "super_admin" | "administrator" | "pastor" | "media";

export async function handleStaffLogin(request: NextRequest, expectedRole: StaffRole) {
  try {
    const body = await request.json();
    const identifier = String(expectedRole === "super_admin" ? body.username || "" : body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!identifier || !password || identifier.length > 255 || password.length > 200) {
      return NextResponse.json({ error: expectedRole === "super_admin" ? "Enter your username and password." : "Enter your email and password." }, { status: 400 });
    }

    const sql = getDb();
    const rows = expectedRole === "super_admin"
      ? await sql`SELECT id,full_name,email,username,password_hash,role,is_active,must_set_password FROM admin_users WHERE lower(username)=${identifier} LIMIT 1`
      : await sql`SELECT id,full_name,email,username,password_hash,role,is_active,must_set_password FROM admin_users WHERE lower(email)=${identifier} LIMIT 1`;
    const staff = rows[0] as {
      id: string; full_name: string; email: string; username?: string | null; password_hash: string;
      role: string; is_active: boolean; must_set_password: boolean;
    } | undefined;

    if (!staff || !staff.is_active || staff.role !== expectedRole) {
      return NextResponse.json({ error: "Username or password is incorrect." }, { status: 401 });
    }
    if (staff.must_set_password) {
      return NextResponse.json({ error: "Complete your first-time password setup before signing in." }, { status: 403 });
    }
    if (!(await bcrypt.compare(password, staff.password_hash))) {
      return NextResponse.json({ error: "Username or password is incorrect." }, { status: 401 });
    }

    const token = await createAdminSession({
      sub: staff.id, email: staff.email, name: staff.full_name, role: staff.role,
    });
    const response = NextResponse.json({ ok: true, name: staff.full_name, role: staff.role });
    response.cookies.set(adminCookieName, token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: 60 * 60 * 8,
    });
    response.cookies.set(adminActivityCookieName, await createActivityToken("admin", ADMIN_IDLE_TIMEOUT_SECONDS), {
      httpOnly: true, secure: process.env.NODE_ENV === "production",
      sameSite: "lax", path: "/", maxAge: ADMIN_IDLE_TIMEOUT_SECONDS,
    });
    await sql`UPDATE admin_users SET last_login_at=NOW() WHERE id=${staff.id}`;
    return response;
  } catch {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
}
