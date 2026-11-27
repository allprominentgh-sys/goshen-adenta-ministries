import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { adminCookieName, createAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password || password.length > 200) return NextResponse.json({ error: "Enter your email and password." }, { status: 400 });
    const sql = getDb();
    const rows = await sql`SELECT id, full_name, email, password_hash, role, is_active FROM admin_users WHERE lower(email) = ${email} LIMIT 1`;
    const admin = rows[0] as {id:string;full_name:string;email:string;password_hash:string;role:string;is_active:boolean} | undefined;
    if (!admin || !admin.is_active || !(await bcrypt.compare(password, admin.password_hash))) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
    }
    const token = await createAdminSession({ sub: admin.id, email: admin.email, name: admin.full_name, role: admin.role });
    const response = NextResponse.json({ ok: true, name: admin.full_name, role: admin.role });
    response.cookies.set(adminCookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
    await sql`UPDATE admin_users SET last_login_at = NOW() WHERE id = ${admin.id}`;
    return response;
  } catch {
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
}
