import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime = "nodejs";
async function session(req: NextRequest) {
  const s = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return s && ["administrator","super_admin"].includes(s.role) ? s : null;
}
async function database() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS church_expenditure_records (
    id BIGSERIAL PRIMARY KEY,
    expense_date DATE NOT NULL,
    category VARCHAR(40) NOT NULL CHECK(category IN ('utilities','maintenance','supplies','transport','welfare','events','salary','vendor','other')),
    payee VARCHAR(160) NOT NULL,
    description VARCHAR(1000) NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK(amount > 0),
    payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
    status VARCHAR(20) NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','approved','rejected','paid')),
    receipt_reference VARCHAR(180),
    payment_reference VARCHAR(180),
    payment_date DATE,
    decision_note VARCHAR(1000),
    recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  return sql;
}
const validDate=(v:unknown)=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v));
const amount=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)&&n>0&&n<=999999999999?Math.round(n*100)/100:null;};
export async function GET(req:NextRequest){
 const s=await session(req);if(!s)return NextResponse.json({error:"Church Administrator or Super Admin access required."},{status:403});
 try{const sql=await database();const records=await sql`SELECT id,expense_date,category,payee,description,amount,payment_method,status,receipt_reference,payment_reference,payment_date,decision_note,created_at,updated_at FROM church_expenditure_records ORDER BY expense_date DESC,created_at DESC LIMIT 1500`;const totals=await sql`SELECT COALESCE(SUM(amount),0)::numeric(14,2) AS total_requested,COALESCE(SUM(amount) FILTER(WHERE status='approved'),0)::numeric(14,2) AS total_approved,COALESCE(SUM(amount) FILTER(WHERE status='paid'),0)::numeric(14,2) AS total_paid,COUNT(*)::int AS record_count FROM church_expenditure_records`;return NextResponse.json({records,summary:totals[0]},{headers:{"Cache-Control":"no-store, private"}});}
 catch(e){console.error("Expenditure load failed:",e);return NextResponse.json({error:"Unable to load expenditure records."},{status:500});}
}
export async function POST(req:NextRequest){
 const s=await session(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can record expenditure."},{status:403});
 try{const b=await req.json(),date=String(b.expense_date||""),category=String(b.category||""),payee=String(b.payee||"").trim(),description=String(b.description||"").trim(),value=amount(b.amount),method=String(b.payment_method||""),receipt=String(b.receipt_reference||"").trim();
 if(!validDate(date)||!["utilities","maintenance","supplies","transport","welfare","events","salary","vendor","other"].includes(category)||!payee||payee.length>160||!description||description.length>1000||value===null||!["cash","mobile_money","bank_transfer","cheque","other"].includes(method)||receipt.length>180)return NextResponse.json({error:"Check the expense date, category, payee, description, positive amount and payment method."},{status:400});
 const sql=await database();const rows=await sql`INSERT INTO church_expenditure_records(expense_date,category,payee,description,amount,payment_method,receipt_reference,recorded_by) VALUES(${date},${category},${payee},${description},${value},${method},${receipt||null},${s.sub}) RETURNING id`;return NextResponse.json({ok:true,id:rows[0]?.id});
 }catch(e){console.error("Expenditure create failed:",e);return NextResponse.json({error:"Unable to save expenditure record."},{status:500});}
}
export async function PATCH(req:NextRequest){
 const s=await session(req);if(!s||s.role!=="administrator")return NextResponse.json({error:"Only Church Administrators can update expenditure records."},{status:403});
 try{const b=await req.json(),id=Number(b.id),status=String(b.status||""),paymentDate=String(b.payment_date||""),paymentReference=String(b.payment_reference||"").trim(),decisionNote=String(b.decision_note||"").trim();
 if(!Number.isSafeInteger(id)||id<1||!["requested","approved","rejected","paid"].includes(status)||paymentReference.length>180||decisionNote.length>1000||(paymentDate&&!validDate(paymentDate))||(status==="paid"&&(!validDate(paymentDate)||!paymentReference)))return NextResponse.json({error:"Invalid status or payment details. Paid expenses require a valid payment date and reference."},{status:400});
 const sql=await database();const existing=await sql`SELECT status FROM church_expenditure_records WHERE id=${id}`;if(!existing.length)return NextResponse.json({error:"Expenditure record not found."},{status:404});const current=String(existing[0].status);const allowed=current==="requested"?["approved","rejected"].includes(status):current==="approved"&&status==="paid";if(!allowed)return NextResponse.json({error:"Expenses must move from Requested to Approved or Rejected, then Approved to Paid. Rejected and Paid records cannot be reversed."},{status:409});if(status!=="paid"&&(paymentDate||paymentReference))return NextResponse.json({error:"Payment details can only be recorded when marking an expense as paid."},{status:400});const rows=await sql`UPDATE church_expenditure_records SET status=${status},payment_date=${paymentDate||null},payment_reference=${paymentReference||null},decision_note=${decisionNote||null},updated_by=${s.sub},updated_at=NOW() WHERE id=${id} AND status=${current} RETURNING id`;if(!rows.length)return NextResponse.json({error:"Expense record changed. Refresh and try again."},{status:409});return NextResponse.json({ok:true});
 }catch(e){console.error("Expenditure update failed:",e);return NextResponse.json({error:"Unable to update expenditure record."},{status:500});}
}
