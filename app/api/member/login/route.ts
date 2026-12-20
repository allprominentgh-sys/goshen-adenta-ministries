import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import { createMemberSession, memberCookieName } from "@/lib/member-auth";
import { memberActivityCookieName, MEMBER_IDLE_TIMEOUT_SECONDS, createActivityToken } from "@/lib/session-activity";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || "").trim();
    const password = String(body.password || "");
    if (!identifier || !password) return NextResponse.json({ error: "Enter your email or phone number and password." }, { status: 400 });
    const sql = getDb();
    const rows = await sql`SELECT id,first_name,last_name,email,phone,password_hash,approval_status,is_active FROM members WHERE (lower(email)=lower(${identifier}) OR phone=${identifier}) AND password_hash IS NOT NULL LIMIT 1`;
    const member = rows[0] as {id:string;first_name:string;last_name:string;email:string|null;phone:string|null;password_hash:string;approval_status:string;is_active:boolean}|undefined;
    if (!member || !member.is_active || !(await bcrypt.compare(password, member.password_hash))) return NextResponse.json({ error: "Email/phone number or password is incorrect." }, { status: 401 });
    if (member.approval_status !== "approved") return NextResponse.json({ error: member.approval_status === "rejected" ? "Your registration was not approved. Please contact the church office." : "Your account is awaiting Church Administrator approval." }, { status: 403 });
    const name = [member.first_name,member.last_name].filter(Boolean).join(" ");
    const token = await createMemberSession({ sub: member.id, name, email: member.email, phone: member.phone });
    const response = NextResponse.json({ ok: true, name });
    response.cookies.set(memberCookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 8 });
    response.cookies.set(memberActivityCookieName, await createActivityToken("member", MEMBER_IDLE_TIMEOUT_SECONDS), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: MEMBER_IDLE_TIMEOUT_SECONDS });
    await sql`UPDATE members SET last_login_at=NOW() WHERE id=${member.id}`;
    return response;
  } catch (error) {
    console.error("Member login:", error);
    return NextResponse.json({ error: "Sign-in is temporarily unavailable." }, { status: 503 });
  }
}
