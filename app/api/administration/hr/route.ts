import { NextRequest,NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime="nodejs";
async function getSession(req:NextRequest){const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);return s&&["administrator","super_admin"].includes(s.role)?s:null;}
async function database(){const sql=getDb();await sql`CREATE TABLE IF NOT EXISTS church_worker_records(
 id BIGSERIAL PRIMARY KEY,
 full_name VARCHAR(160) NOT NULL,
 worker_type VARCHAR(20) NOT NULL CHECK(worker_type IN ('staff','volunteer')),
 department VARCHAR(120) NOT NULL,
 position_title VARCHAR(120) NOT NULL,
 phone VARCHAR(40),
 email VARCHAR(254),
 start_date DATE,
 status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK(status IN ('active','on_leave','inactive')),
 notes TEXT,
 show_in_member_directory BOOLEAN NOT NULL DEFAULT FALSE,
 created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;
 await sql`ALTER TABLE church_worker_records ADD COLUMN IF NOT EXISTS show_in_member_directory BOOLEAN NOT NULL DEFAULT FALSE`;
 return sql;}
function validate(b:any){const fullName=String(b.full_name||"").trim(),type=String(b.worker_type||""),department=String(b.department||"").trim(),position=String(b.position_title||"").trim(),phone=String(b.phone||"").trim(),email=String(b.email||"").trim(),startDate=String(b.start_date||""),status=String(b.status||"active"),notes=String(b.notes||"").trim();if(!fullName||fullName.length>160||!["staff","volunteer"].includes(type)||!department||department.length>120||!position||position.length>120||phone.length>40||email.length>254||(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||(startDate&&!/^\d{4}-\d{2}-\d{2}$/.test(startDate))||!["active","on_leave","inactive"].includes(status)||notes.length>3000)return null;return{fullName,type,department,position,phone,email,startDate,status,notes,showInDirectory:b.show_in_member_directory===true};}
export async function GET(req:NextRequest){const s=await getSession(req);if(!s)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});try{const sql=await database();const workers=await sql`SELECT id,full_name,worker_type,department,position_title,phone,email,start_date,status,notes,show_in_member_directory,created_at,updated_at FROM church_worker_records ORDER BY full_name ASC LIMIT 1000`;const totals=await sql`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE status='active')::int AS active,COUNT(*) FILTER(WHERE worker_type='staff')::int AS staff,COUNT(*) FILTER(WHERE worker_type='volunteer')::int AS volunteers FROM church_worker_records`;return NextResponse.json({workers,summary:totals[0]},{headers:{"Cache-Control":"no-store"}});}catch(e){console.error("Worker records load failed:",e);return NextResponse.json({error:"Unable to load worker records."},{status:500});}}
export async function POST(req:NextRequest){const s=await getSession(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can create worker records."},{status:403});try{const b=validate(await req.json());if(!b)return NextResponse.json({error:"Check the name, worker type, department, position and contact details."},{status:400});const sql=await database();const rows=await sql`INSERT INTO church_worker_records(full_name,worker_type,department,position_title,phone,email,start_date,status,notes,show_in_member_directory,created_by) VALUES(${b.fullName},${b.type},${b.department},${b.position},${b.phone||null},${b.email||null},${b.startDate||null},${b.status},${b.notes||null},${b.showInDirectory},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});}catch(e){console.error("Worker record create failed:",e);return NextResponse.json({error:"Unable to create worker record."},{status:500});}}
export async function PATCH(req:NextRequest){const s=await getSession(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can update worker records."},{status:403});try{const body=await req.json(),id=Number(body.id),b=validate(body);if(!Number.isSafeInteger(id)||id<1||!b)return NextResponse.json({error:"Invalid worker record or fields."},{status:400});const sql=await database();const rows=await sql`UPDATE church_worker_records SET full_name=${b.fullName},worker_type=${b.type},department=${b.department},position_title=${b.position},phone=${b.phone||null},email=${b.email||null},start_date=${b.startDate||null},status=${b.status},notes=${b.notes||null},show_in_member_directory=${b.showInDirectory},updated_at=NOW() WHERE id=${id} RETURNING id`;if(!rows.length)return NextResponse.json({error:"Worker record not found."},{status:404});return NextResponse.json({ok:true});}catch(e){console.error("Worker record update failed:",e);return NextResponse.json({error:"Unable to update worker record."},{status:500});}}
