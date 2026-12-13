import { NextRequest,NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime="nodejs";
async function sessionFor(req:NextRequest){const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);return s&&["administrator","super_admin"].includes(s.role)?s:null;}
async function database(){const sql=getDb();await sql`CREATE TABLE IF NOT EXISTS church_finance_income(
 id BIGSERIAL PRIMARY KEY,
 entry_date DATE NOT NULL,
 category VARCHAR(30) NOT NULL CHECK(category IN ('tithe','offering','donation','fundraising','other')),
 amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
 payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
 reference VARCHAR(120),
 description VARCHAR(500),
 recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;return sql;}
export async function GET(req:NextRequest){const s=await sessionFor(req);if(!s)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});try{const sql=await database();const entries=await sql`SELECT id,entry_date,category,amount,payment_method,reference,description,created_at FROM church_finance_income ORDER BY entry_date DESC,created_at DESC LIMIT 1000`;const totals=await sql`SELECT COALESCE(SUM(amount),0)::numeric(14,2) AS total_income,COALESCE(SUM(amount) FILTER(WHERE entry_date>=date_trunc('month',CURRENT_DATE)),0)::numeric(14,2) AS month_income,COUNT(*)::int AS entry_count FROM church_finance_income`;return NextResponse.json({entries,summary:totals[0]},{headers:{"Cache-Control":"no-store"}});}catch(e){console.error("Finance records load failed:",e);return NextResponse.json({error:"Unable to load finance records."},{status:500});}}
export async function POST(req:NextRequest){const s=await sessionFor(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can record financial income."},{status:403});try{const b=await req.json();const date=String(b.entry_date||""),category=String(b.category||""),amount=Number(b.amount),method=String(b.payment_method||""),reference=String(b.reference||"").trim(),description=String(b.description||"").trim();if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!["tithe","offering","donation","fundraising","other"].includes(category)||!Number.isFinite(amount)||amount<=0||amount>999999999999||!["cash","mobile_money","bank_transfer","cheque","other"].includes(method)||reference.length>120||description.length>500)return NextResponse.json({error:"Check the date, income category, positive amount, payment method and field lengths."},{status:400});const sql=await database();const rows=await sql`INSERT INTO church_finance_income(entry_date,category,amount,payment_method,reference,description,recorded_by) VALUES(${date},${category},${amount.toFixed(2)},${method},${reference||null},${description||null},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});}catch(e){console.error("Finance income save failed:",e);return NextResponse.json({error:"Unable to save income record."},{status:500});}}
