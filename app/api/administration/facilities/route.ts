import {NextRequest,NextResponse} from "next/server";
import {getDb} from "@/lib/db";
import {readAdminSession} from "@/lib/auth";
export const runtime="nodejs";
async function auth(req:NextRequest){const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);return s&&["administrator","super_admin"].includes(s.role)?s:null;}
async function db(){const sql=getDb();await sql`CREATE TABLE IF NOT EXISTS church_facility_maintenance(
 id BIGSERIAL PRIMARY KEY,
 facility VARCHAR(160) NOT NULL,
 request_title VARCHAR(180) NOT NULL,
 category VARCHAR(40) NOT NULL CHECK(category IN ('electrical','plumbing','cleaning','building','security','furniture','equipment','grounds','other')),
 description TEXT NOT NULL,
 priority VARCHAR(20) NOT NULL DEFAULT 'normal' CHECK(priority IN ('low','normal','high','urgent')),
 status VARCHAR(24) NOT NULL DEFAULT 'reported' CHECK(status IN ('reported','in_progress','completed','cancelled')),
 reported_date DATE NOT NULL,
 due_date DATE,
 completed_date DATE,
 assigned_to VARCHAR(160),
 estimated_cost NUMERIC(14,2) CHECK(estimated_cost IS NULL OR estimated_cost>=0),
 actual_cost NUMERIC(14,2) CHECK(actual_cost IS NULL OR actual_cost>=0),
 vendor_reference VARCHAR(180),
 resolution_notes TEXT,
 recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 updated_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
 updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;return sql;}
const dateOk=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
const cost=(v:unknown)=>{if(v===""||v===null||v===undefined)return null;const n=Number(v);return Number.isFinite(n)&&n>=0&&n<=999999999999?Math.round(n*100)/100:undefined;};
export async function GET(req:NextRequest){const s=await auth(req);if(!s)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});try{const sql=await db();const records=await sql`SELECT id,facility,request_title,category,description,priority,status,reported_date,due_date,completed_date,assigned_to,estimated_cost,actual_cost,vendor_reference,resolution_notes,created_at,updated_at FROM church_facility_maintenance ORDER BY CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END,reported_date DESC LIMIT 1500`;const totals=await sql`SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE status='reported')::int AS reported,COUNT(*) FILTER(WHERE status='in_progress')::int AS in_progress,COUNT(*) FILTER(WHERE status='completed')::int AS completed,COALESCE(SUM(actual_cost),0)::numeric(14,2) AS actual_cost FROM church_facility_maintenance`;return NextResponse.json({records,summary:totals[0]},{headers:{"Cache-Control":"no-store, private"}});}catch(e){console.error("Facilities load failed:",e);return NextResponse.json({error:"Unable to load maintenance records."},{status:500});}}
export async function POST(req:NextRequest){const s=await auth(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can create maintenance records."},{status:403});try{const b=await req.json(),facility=String(b.facility||"").trim(),title=String(b.request_title||"").trim(),category=String(b.category||""),description=String(b.description||"").trim(),priority=String(b.priority||"normal"),reported=String(b.reported_date||""),due=String(b.due_date||""),assigned=String(b.assigned_to||"").trim(),estimate=cost(b.estimated_cost);if(!facility||facility.length>160||!title||title.length>180||!["electrical","plumbing","cleaning","building","security","furniture","equipment","grounds","other"].includes(category)||!description||description.length>4000||!["low","normal","high","urgent"].includes(priority)||!dateOk(reported)||(due&&!dateOk(due))||assigned.length>160||estimate===undefined)return NextResponse.json({error:"Check facility, title, category, description, priority, dates and estimated cost."},{status:400});const sql=await db();const rows=await sql`INSERT INTO church_facility_maintenance(facility,request_title,category,description,priority,reported_date,due_date,assigned_to,estimated_cost,recorded_by) VALUES(${facility},${title},${category},${description},${priority},${reported},${due||null},${assigned||null},${estimate},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});}catch(e){console.error("Maintenance create failed:",e);return NextResponse.json({error:"Unable to create maintenance record."},{status:500});}}
export async function PATCH(req:NextRequest){const s=await auth(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can update maintenance records."},{status:403});try{const b=await req.json(),id=Number(b.id),status=String(b.status||""),assigned=String(b.assigned_to||"").trim(),due=String(b.due_date||""),actual=cost(b.actual_cost),vendor=String(b.vendor_reference||"").trim(),notes=String(b.resolution_notes||"").trim();if(!Number.isSafeInteger(id)||id<1||!["reported","in_progress","completed","cancelled"].includes(status)||assigned.length>160||(due&&!dateOk(due))||actual===undefined||vendor.length>180||notes.length>4000)return NextResponse.json({error:"Check status, assignment, dates and completion details."},{status:400});if(status==="completed"&&!notes)return NextResponse.json({error:"Add resolution notes before marking the work completed."},{status:400});const sql=await db();const rows=await sql`UPDATE church_facility_maintenance SET status=${status},assigned_to=${assigned||null},due_date=${due||null},actual_cost=${actual},vendor_reference=${vendor||null},resolution_notes=${notes||null},completed_date=CASE WHEN ${status}='completed' THEN COALESCE(completed_date,CURRENT_DATE) ELSE NULL END,updated_by=${s.sub},updated_at=NOW() WHERE id=${id} RETURNING id`;if(!rows.length)return NextResponse.json({error:"Maintenance record not found."},{status:404});return NextResponse.json({ok:true});}catch(e){console.error("Maintenance update failed:",e);return NextResponse.json({error:"Unable to update maintenance record."},{status:500});}}
