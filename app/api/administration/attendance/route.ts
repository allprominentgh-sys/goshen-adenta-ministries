import { NextRequest,NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime="nodejs";
async function authorize(req:NextRequest){const session=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);if(!session||!["administrator","super_admin"].includes(session.role))return null;return session;}
async function database(){const sql=getDb();await sql`CREATE TABLE IF NOT EXISTS church_attendance_records(
 id BIGSERIAL PRIMARY KEY,
 attendee_name VARCHAR(160) NOT NULL,
 attendee_type VARCHAR(20) NOT NULL CHECK(attendee_type IN ('member','worker','visitor')),
 service_name VARCHAR(160) NOT NULL,
 attendance_date DATE NOT NULL,
 status VARCHAR(20) NOT NULL CHECK(status IN ('present','absent')),
 notes TEXT,
 recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;return sql;}
export async function GET(req:NextRequest){const session=await authorize(req);if(!session)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});try{const sql=await database();const entries=await sql`SELECT id,attendee_name,attendee_type,service_name,attendance_date,status,notes,created_at FROM church_attendance_records ORDER BY attendance_date DESC,created_at DESC LIMIT 500`;return NextResponse.json({entries},{headers:{"Cache-Control":"no-store"}});}catch(e){console.error("Attendance load failed:",e);return NextResponse.json({error:"Unable to load attendance records."},{status:500});}}
export async function POST(req:NextRequest){const session=await authorize(req);if(!session||session.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can record attendance."},{status:403});try{const b=await req.json();const name=String(b.attendee_name||"").trim(),type=String(b.attendee_type||""),service=String(b.service_name||"").trim(),date=String(b.attendance_date||""),status=String(b.status||""),notes=String(b.notes||"").trim();if(!name||name.length>160||!service||service.length>160||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!["member","worker","visitor"].includes(type)||!["present","absent"].includes(status)||notes.length>2000)return NextResponse.json({error:"Check the attendee, service, date, category and status fields."},{status:400});const sql=await database();const rows=await sql`INSERT INTO church_attendance_records(attendee_name,attendee_type,service_name,attendance_date,status,notes,recorded_by) VALUES(${name},${type},${service},${date},${status},${notes||null},${session.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});}catch(e){console.error("Attendance save failed:",e);return NextResponse.json({error:"Unable to save attendance record."},{status:500});}}
export async function DELETE(req:NextRequest){const session=await authorize(req);if(!session||session.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can delete attendance records."},{status:403});try{const b=await req.json(),id=Number(b.id);if(!Number.isSafeInteger(id)||id<1)return NextResponse.json({error:"Invalid attendance record."},{status:400});const sql=await database();const rows=await sql`DELETE FROM church_attendance_records WHERE id=${id} RETURNING id`;if(!rows.length)return NextResponse.json({error:"Attendance record not found."},{status:404});return NextResponse.json({ok:true});}catch(e){console.error("Attendance delete failed:",e);return NextResponse.json({error:"Unable to delete attendance record."},{status:500});}}
