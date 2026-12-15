import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";
async function authorised(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return session && ["pastor", "super_admin"].includes(session.role) ? session : null;
}
async function database() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS pastor_duties (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    assigned_to UUID NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    due_at TIMESTAMPTZ,
    status VARCHAR(24) NOT NULL DEFAULT 'assigned' CHECK(status IN ('assigned','in_progress','completed')),
    created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS pastor_meetings (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(180) NOT NULL,
    agenda TEXT,
    meeting_at TIMESTAMPTZ NOT NULL,
    venue VARCHAR(200),
    attendees UUID[] NOT NULL DEFAULT '{}',
    created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}
export async function GET(req: NextRequest) {
  const session = await authorised(req);
  if (!session) return NextResponse.json({error:"Pastoral access required."},{status:403});
  try {
    const sql = await database();
    const [staff,duties,meetings] = await Promise.all([
      sql`SELECT id,full_name,email,role FROM admin_users WHERE is_active=true AND role IN ('administrator','media','pastor') ORDER BY full_name`,
      sql`SELECT d.id,d.title,d.description,d.assigned_to,d.due_at,d.status,d.created_at,u.full_name AS assignee_name,u.email AS assignee_email,u.role AS assignee_role FROM pastor_duties d JOIN admin_users u ON u.id=d.assigned_to ORDER BY d.created_at DESC LIMIT 200`,
      sql`SELECT m.id,m.title,m.agenda,m.meeting_at,m.venue,m.attendees,m.created_at,COALESCE((SELECT json_agg(json_build_object('id',u.id,'name',u.full_name,'email',u.email)) FROM admin_users u WHERE u.id=ANY(m.attendees)),'[]'::json) AS attendee_details FROM pastor_meetings m ORDER BY m.meeting_at DESC LIMIT 200`
    ]);
    return NextResponse.json({staff,duties,meetings},{headers:{"Cache-Control":"no-store"}});
  } catch(error) {
    console.error("Pastor profile workspace GET failed:",error);
    return NextResponse.json({error:"Unable to load the pastoral leadership workspace."},{status:500});
  }
}
export async function POST(req: NextRequest) {
  const session = await authorised(req);
  if (!session || session.role !== "pastor") return NextResponse.json({error:"Only the Head Pastor can assign duties and meetings."},{status:403});
  try {
    const body = await req.json();
    const sql = await database();
    if (body.kind === "duty") {
      const title=String(body.title||"").trim(), description=String(body.description||"").trim();
      const assignedTo=String(body.assigned_to||"");
      const dueAt=body.due_at?new Date(body.due_at):null;
      if(title.length<3||title.length>180||description.length>6000||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assignedTo)||(dueAt&&Number.isNaN(dueAt.getTime()))) return NextResponse.json({error:"Check the duty title, assignee and due date."},{status:400});
      const target=await sql`SELECT id FROM admin_users WHERE id=${assignedTo} AND is_active=true AND role IN ('administrator','media','pastor') LIMIT 1`;
      if(!target.length)return NextResponse.json({error:"Choose an active authorised staff account."},{status:400});
      const rows=await sql`INSERT INTO pastor_duties(title,description,assigned_to,due_at,created_by) VALUES(${title},${description||null},${assignedTo},${dueAt},${session.sub}) RETURNING id`;
      return NextResponse.json({ok:true,id:rows[0]?.id});
    }
    if (body.kind === "meeting") {
      const title=String(body.title||"").trim(),agenda=String(body.agenda||"").trim(),venue=String(body.venue||"").trim();
      const meetingAt=new Date(String(body.meeting_at||""));
      const attendeeValues: unknown[] = Array.isArray(body.attendees) ? body.attendees : [];
      const attendees: string[] = [...new Set(attendeeValues.map((id: unknown) => typeof id === "string" ? id.trim() : ""))];
      if(title.length<3||title.length>180||agenda.length>6000||venue.length>200||Number.isNaN(meetingAt.getTime())||!attendees.length||attendees.length>100||attendees.some(id=>! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))) return NextResponse.json({error:"Enter a meeting title, valid date/time and at least one authorised attendee."},{status:400});
      const valid=await sql`SELECT id FROM admin_users WHERE id=ANY(${attendees}::uuid[]) AND is_active=true AND role IN ('administrator','media','pastor')`;
      if(valid.length!==attendees.length)return NextResponse.json({error:"All attendees must be active authorised staff accounts."},{status:400});
      const rows=await sql`INSERT INTO pastor_meetings(title,agenda,meeting_at,venue,attendees,created_by) VALUES(${title},${agenda||null},${meetingAt},${venue||null},${attendees}::uuid[],${session.sub}) RETURNING id`;
      return NextResponse.json({ok:true,id:rows[0]?.id});
    }
    return NextResponse.json({error:"Choose a duty or meeting action."},{status:400});
  } catch(error) {
    console.error("Pastor profile workspace POST failed:",error);
    return NextResponse.json({error:"Unable to save this assignment."},{status:500});
  }
}
