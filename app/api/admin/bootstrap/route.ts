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
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (name.length < 2 || name.length > 160 || !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email) || password.length < 6 || password.length > 8) {
      return NextResponse.json({ error: "Enter a name, valid email, and password between 6 and 8 characters." }, { status: 400 });
    }
    const sql = getDb();
    const existing = await sql`SELECT COUNT(*)::int AS count FROM admin_users`;
    if (Number(existing[0]?.count || 0) > 0) return NextResponse.json({ error: "Initial administrator has already been created." }, { status: 409 });
    const hash = await bcrypt.hash(password, 12);
    await sql`INSERT INTO admin_users (full_name, email, password_hash, role) VALUES (${name}, ${email}, ${hash}, 'super_admin')`;
    return NextResponse.json({ ok: true, message: "Super administrator created. You can now sign in." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the administrator. Check the details and try again." }, { status: 503 });
  }
}
