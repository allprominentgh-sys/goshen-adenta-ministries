import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readMemberSession } from "@/lib/member-auth";

export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const member = await readMemberSession(request.cookies.get("goshen_member_session")?.value);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const sql = getDb();
    const [prayers, testimonies] = await Promise.all([
      sql`SELECT id, request, status, created_at FROM member_prayer_requests WHERE member_id = ${member.sub} ORDER BY created_at DESC LIMIT 30`,
      sql`SELECT id, title, body, is_public, review_status, created_at FROM member_testimonies WHERE member_id = ${member.sub} ORDER BY created_at DESC LIMIT 30`
    ]);
    return NextResponse.json({ prayers, testimonies }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Member care fetch failed", error);
    return NextResponse.json({ error: "Unable to load your submissions." }, { status: 500 });
  }
}
export async function POST(request: NextRequest) {
  const member = await readMemberSession(request.cookies.get("goshen_member_session")?.value);
  if (!member) return NextResponse.json({ error: "Member sign-in required." }, { status: 401 });
  try {
    const body = await request.json();
    const kind = body.kind;
    const sql = getDb();
    if (kind === "prayer") {
      const message = typeof body.request === "string" ? body.request.trim() : "";
      if (message.length < 5 || message.length > 5000) return NextResponse.json({ error: "Prayer request must be between 5 and 5,000 characters." }, { status: 400 });
      const saved = await sql`INSERT INTO member_prayer_requests (member_id, request, is_confidential) VALUES (${member.sub}, ${message}, true) RETURNING id`;
      try { await sql`INSERT INTO pastoral_notifications (notification_type, submission_id, message) VALUES ('prayer', ${saved[0].id}, 'A member submitted a confidential prayer request.')`; } catch (notifyError) { console.error("Pastoral notification insert failed", notifyError); }
      return NextResponse.json({ message: "Your confidential prayer request has been sent to the pastoral team." });
    }
    if (kind === "testimony") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const message = typeof body.body === "string" ? body.body.trim() : "";
      if (title.length < 3 || title.length > 180 || message.length < 10 || message.length > 8000) return NextResponse.json({ error: "Enter a title (3–180 characters) and testimony (10–8,000 characters)." }, { status: 400 });
      const saved = await sql`INSERT INTO member_testimonies (member_id, title, body, is_public, review_status) VALUES (${member.sub}, ${title}, ${message}, false, 'pending') RETURNING id`;
      try { await sql`INSERT INTO pastoral_notifications (notification_type, submission_id, message) VALUES ('testimony', ${saved[0].id}, 'A member submitted a testimony for pastoral review.')`; } catch (notifyError) { console.error("Pastoral notification insert failed", notifyError); }
      return NextResponse.json({ message: "Your testimony has been submitted privately for pastoral review." });
    }
    return NextResponse.json({ error: "Unknown submission type." }, { status: 400 });
  } catch (error) {
    console.error("Member care submission failed", error);
    return NextResponse.json({ error: "Unable to submit. Please try again." }, { status: 500 });
  }
}
