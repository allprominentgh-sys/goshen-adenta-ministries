import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const firstName = String(body.first_name || "").trim();
    const lastName = String(body.last_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase() || null;
    const phone = String(body.phone || "").trim() || null;
    const password = String(body.password || "");
    const repeatPassword = String(body.repeat_password || "");
    if (!firstName || !lastName || (!email && !phone)) return NextResponse.json({ error: "Enter your full name and an email address or phone number." }, { status: 400 });
    if (firstName.length > 100 || lastName.length > 100 || (email && email.length > 255) || (phone && phone.length > 40)) return NextResponse.json({ error: "Please check your details and try again." }, { status: 400 });
    if (password.length < 8 || password.length > 200) return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
    if (password !== repeatPassword) return NextResponse.json({ error: "Passwords do not match." }, { status: 400 });
    const sql = getDb();
    const existing = await sql`SELECT id FROM members WHERE ( ${email}::text IS NOT NULL AND lower(email)=${email} ) OR ( ${phone}::text IS NOT NULL AND phone=${phone} ) LIMIT 1`;
    if (existing.length) return NextResponse.json({ error: "An account with that email or phone number already exists. Please sign in or contact the church office." }, { status: 409 });
    const hash = await bcrypt.hash(password, 12);
    await sql`INSERT INTO members (first_name,last_name,email,phone,password_hash,approval_status,membership_status) VALUES (${firstName},${lastName},${email},${phone},${hash},'pending','new_member')`;
    return NextResponse.json({ ok: true, message: "Registration received. Your account is pending Church Administrator approval." }, { status: 201 });
  } catch (error) {
    console.error("Member registration:", error);
    return NextResponse.json({ error: "Registration is temporarily unavailable. Please try again." }, { status: 500 });
  }
}
