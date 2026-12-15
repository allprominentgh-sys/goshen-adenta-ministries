import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createHash } from "crypto";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";
const ALLOWED_ROLES = ["super_admin", "administrator", "media", "pastor"];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const code = String(body.setupCode || "");
    const password = String(body.password || "");
    if (!email || code.length < 20 || password.length < 12 || password.length > 128) {
      return NextResponse.json({ error: "Check your email, setup code and password. Password must be at least 12 characters." }, { status: 400 });
    }
    const tokenHash = createHash("sha256").update(code).digest("hex");
    const legacyTokenHash = createHash("md5").update(code).digest("hex");
    const db = getDb();
    const rows = await db`SELECT id, role FROM admin_users WHERE lower(email)=${email} AND role IN ('super_admin','administrator','media','pastor') AND is_active=true AND must_set_password=true AND setup_token_hash IN (${tokenHash}, ${legacyTokenHash}) AND setup_token_expires_at>NOW() LIMIT 1`;
    if (!rows.length) return NextResponse.json({ error: "Setup code is invalid or expired. Ask the Super Admin for a new account setup." }, { status: 400 });
    const passwordHash = await bcrypt.hash(password, 12);
    const updated = await db`UPDATE admin_users SET password_hash=${passwordHash},must_set_password=false,setup_token_hash=NULL,setup_token_expires_at=NULL,updated_at=NOW() WHERE id=${rows[0].id} AND must_set_password=true AND setup_token_hash IN (${tokenHash}, ${legacyTokenHash}) RETURNING id`;
    if (!updated.length) return NextResponse.json({ error: "This setup code has already been used. Please sign in." }, { status: 409 });
    return NextResponse.json({ ok: true, role: rows[0].role, message: "Password created. You can now sign in." });
  } catch {
    return NextResponse.json({ error: "Password setup failed. Please try again." }, { status: 500 });
  }
}
