import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const runtime = "nodejs";

const allowedPositions = ["Keyboardist", "Drummer", "Bassist / Guitarist", "Lead Vocalist", "Backup Vocalist", "Sound Engineer", "Media / Live Production"];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const fullName = String(body.full_name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const position = String(body.position || "").trim();
    const experience = String(body.experience || "").trim();
    const availability = String(body.availability || "").trim();
    const message = String(body.message || "").trim();

    if (!fullName || !email || !phone || !position || !experience || !availability) {
      return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
    }
    if (fullName.length > 200 || email.length > 255 || phone.length > 40 || message.length > 3000) {
      return NextResponse.json({ error: "One or more fields are too long." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (!allowedPositions.includes(position)) {
      return NextResponse.json({ error: "Please select a listed position." }, { status: 400 });
    }
    const sql = getDb();
    await sql`INSERT INTO music_ministry_applications (full_name,email,phone,position,experience,availability,message) VALUES (${fullName},${email},${phone},${position},${experience},${availability},${message || null})`;
    return NextResponse.json({ ok: true, message: "Your application has been received. Thank you for your interest in serving with Goshen Ministries." }, { status: 201 });
  } catch (error) {
    console.error("Music ministry application:", error);
    return NextResponse.json({ error: "We could not submit your application right now. Please try again shortly." }, { status: 500 });
  }
}
