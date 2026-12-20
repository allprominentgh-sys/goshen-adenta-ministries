import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";

function clean(value: unknown, max: number) {
  const text = String(value ?? "").trim();
  return text ? text.slice(0, max) : null;
}

export async function GET(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const sql = getDb();
    const rows = await sql`
      SELECT id, first_name, last_name, email, phone, date_of_birth,
             address, occupation, hobbies, hometown, member_number
      FROM members WHERE id = ${session.sub} LIMIT 1
    `;
    if (!rows.length) return NextResponse.json({ error: "Member account not found." }, { status: 404 });
    return NextResponse.json({ profile: rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member profile load:", error);
    return NextResponse.json({ error: "Unable to load your profile." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await readMemberSession(req.cookies.get("goshen_member_session")?.value);
  if (!session) return NextResponse.json({ error: "Member authentication required." }, { status: 401 });
  try {
    const body = await req.json();
    const email = clean(body.email, 255)?.toLowerCase() ?? null;
    const phone = clean(body.phone, 40);
    const address = clean(body.address, 500);
    const occupation = clean(body.occupation, 120);
    const hometown = clean(body.hometown, 160);
    const hobbies = clean(body.hobbies, 1000);
    const dobInput = clean(body.date_of_birth, 10);
    let dateOfBirth: string | null = null;
    if (dobInput) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dobInput) || Number.isNaN(Date.parse(dobInput)) || new Date(dobInput) > new Date()) {
        return NextResponse.json({ error: "Enter a valid date of birth that is not in the future." }, { status: 400 });
      }
      dateOfBirth = dobInput;
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    if (phone && !/^[+0-9()\-\s]{7,40}$/.test(phone)) {
      return NextResponse.json({ error: "Enter a valid phone number." }, { status: 400 });
    }

    const sql = getDb();
    const conflicts = await sql`
      SELECT id FROM members
      WHERE id <> ${session.sub}
        AND ((${email}::text IS NOT NULL AND lower(email) = ${email})
          OR (${phone}::text IS NOT NULL AND phone = ${phone}))
      LIMIT 1
    `;
    if (conflicts.length) {
      return NextResponse.json({ error: "That email address or phone number is already used by another member." }, { status: 409 });
    }
    const rows = await sql`
      UPDATE members SET
        email = ${email},
        phone = ${phone},
        date_of_birth = ${dateOfBirth}::date,
        address = ${address},
        occupation = ${occupation},
        hobbies = ${hobbies},
        hometown = ${hometown},
        updated_at = NOW()
      WHERE id = ${session.sub}
      RETURNING id, first_name, last_name, email, phone, date_of_birth,
                address, occupation, hobbies, hometown, member_number
    `;
    if (!rows.length) return NextResponse.json({ error: "Member account not found." }, { status: 404 });
    return NextResponse.json({ ok: true, message: "Your profile has been updated.", profile: rows[0] });
  } catch (error) {
    console.error("Member profile update:", error);
    return NextResponse.json({ error: "Unable to save your profile. Please try again." }, { status: 500 });
  }
}
