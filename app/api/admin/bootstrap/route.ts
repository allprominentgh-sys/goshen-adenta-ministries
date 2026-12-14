import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
function safeEqual(a: string, b: string) {
  const left = Buffer.from(a); const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
export async function POST(request: NextRequest) {
  const expected = process.env.ADMIN_BOOTSTRAP_TOKEN;
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\\s+/i, "") || "";
  if (!expected || !safeEqual(expected, supplied)) return NextResponse.json({ error: "Not authorized." }, { status: 401 });
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2 || name.length > 160 || !/^[a-z0-9_]{3,32}$/.test(username) || password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Use the username superadmin and a password of at least 12 characters." }, { status: 400 });
    }
    const sql = getDb();
    const existing = await sql`SELECT id FROM admin_users WHERE lower(username)=${username} LIMIT 1`;
    if (existing.length) return NextResponse.json({ error: "That username is already registered." }, { status: 409 });
    const hash = await bcrypt.hash(password, 12);
    // Keep the legacy email column populated for compatibility with existing staff-management code.
    const compatibilityEmail = `superadmin-${username}@accounts.goshenmin-adenta.invalid`;
    await sql`INSERT INTO admin_users (full_name, email, username, password_hash, role, is_active, must_set_password) VALUES (${name}, ${compatibilityEmail}, ${username}, ${hash}, 'super_admin', true, false)`;
    return NextResponse.json({ ok: true, message: "Super Admin account created. Sign in using your username." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the administrator. Check the details and try again." }, { status: 503 });
  }
}
