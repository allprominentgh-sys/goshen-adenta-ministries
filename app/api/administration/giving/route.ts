import { NextRequest,NextResponse } from "next/server";
import {getDb} from "@/lib/db";
import {readAdminSession} from "@/lib/auth";
export const runtime="nodejs";
async function auth(req:NextRequest){const s=await readAdminSession(req.cookies.get("goshen_admin_session")?.value);return s&&["administrator","super_admin"].includes(s.role)?s:null;}
async function database(){const sql=getDb();await sql`CREATE TABLE IF NOT EXISTS church_giving_records(
 id BIGSERIAL PRIMARY KEY,
 giver_name VARCHAR(160) NOT NULL,
 giver_type VARCHAR(20) NOT NULL CHECK(giver_type IN ('member','visitor','anonymous','organization')),
 contact VARCHAR(80),
 giving_date DATE NOT NULL,
 giving_type VARCHAR(30) NOT NULL CHECK(giving_type IN ('tithe','offering','donation','fundraising','missions','welfare','other')),
 amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
 payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
 transaction_reference VARCHAR(160),
 service_or_campaign VARCHAR(160),
 notes VARCHAR(700),
 recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)`;
 await sql`CREATE TABLE IF NOT EXISTS church_finance_income(
  id BIGSERIAL PRIMARY KEY,
  entry_date DATE NOT NULL,
  category VARCHAR(30) NOT NULL CHECK(category IN ('tithe','offering','donation','fundraising','other')),
  amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
  payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
  giving_record_id BIGINT REFERENCES church_giving_records(id) ON DELETE RESTRICT,
  reference VARCHAR(120),
  description VARCHAR(500),
  recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
 )`;
 await sql`ALTER TABLE church_finance_income ADD COLUMN IF NOT EXISTS giving_record_id BIGINT REFERENCES church_giving_records(id) ON DELETE RESTRICT`;
 await sql`CREATE UNIQUE INDEX IF NOT EXISTS church_finance_income_giving_record_unique ON church_finance_income(giving_record_id) WHERE giving_record_id IS NOT NULL`;
 return sql;}
const dateOk=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
export async function GET(req:NextRequest){const s=await auth(req);if(!s)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});try{const sql=await database();const records=await sql`SELECT id,giver_name,giver_type,contact,giving_date,giving_type,amount,payment_method,transaction_reference,service_or_campaign,notes,created_at,(SELECT id FROM church_finance_income fi WHERE fi.giving_record_id=church_giving_records.id LIMIT 1) AS finance_entry_id FROM church_giving_records ORDER BY giving_date DESC,created_at DESC LIMIT 2000`;const totals=await sql`SELECT COALESCE(SUM(amount),0)::numeric(14,2) AS total_amount,COALESCE(SUM(amount) FILTER(WHERE giving_date>=date_trunc('month',CURRENT_DATE)),0)::numeric(14,2) AS month_amount,COUNT(*)::int AS record_count FROM church_giving_records`;return NextResponse.json({records,summary:totals[0]},{headers:{"Cache-Control":"no-store, private"}});}catch(e){console.error("Giving records load failed:",e);return NextResponse.json({error:"Unable to load giving records."},{status:500});}}
export async function POST(req:NextRequest){const s=await auth(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can record giving."},{status:403});try{const b=await req.json(),name=String(b.giver_name||"").trim(),type=String(b.giver_type||""),contact=String(b.contact||"").trim(),date=String(b.giving_date||""),giving=String(b.giving_type||""),amount=Number(b.amount),method=String(b.payment_method||""),reference=String(b.transaction_reference||"").trim(),campaign=String(b.service_or_campaign||"").trim(),notes=String(b.notes||"").trim();if(!name||name.length>160||!["member","visitor","anonymous","organization"].includes(type)||contact.length>80||!dateOk(date)||!["tithe","offering","donation","fundraising","missions","welfare","other"].includes(giving)||!Number.isFinite(amount)||amount<=0||amount>999999999999||!["cash","mobile_money","bank_transfer","cheque","other"].includes(method)||reference.length>160||campaign.length>160||notes.length>700)return NextResponse.json({error:"Check giver, date, giving category, positive amount, payment method and field lengths."},{status:400});const sql=await database();const rows=await sql`INSERT INTO church_giving_records(giver_name,giver_type,contact,giving_date,giving_type,amount,payment_method,transaction_reference,service_or_campaign,notes,recorded_by) VALUES(${name},${type},${contact||null},${date},${giving},${Math.round(amount*100)/100},${method},${reference||null},${campaign||null},${notes||null},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});}catch(e){console.error("Giving record create failed:",e);return NextResponse.json({error:"Unable to save giving record."},{status:500});}}
