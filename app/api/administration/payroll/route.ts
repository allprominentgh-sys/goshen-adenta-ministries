import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";
export const runtime = "nodejs";
async function session(req: NextRequest) {
  const value = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  return value && ["administrator", "super_admin"].includes(value.role) ? value : null;
}
async function db() {
  const sql = getDb();
  await sql`CREATE TABLE IF NOT EXISTS church_payroll_records (
    id BIGSERIAL PRIMARY KEY,
    worker_id BIGINT NOT NULL REFERENCES church_worker_records(id) ON DELETE RESTRICT,
    worker_name VARCHAR(160) NOT NULL,
    department VARCHAR(120) NOT NULL,
    position_title VARCHAR(120) NOT NULL,
    pay_period DATE NOT NULL,
    base_salary NUMERIC(14,2) NOT NULL CHECK(base_salary >= 0),
    allowances NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(allowances >= 0),
    deductions NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(deductions >= 0),
    gross_pay NUMERIC(14,2) NOT NULL CHECK(gross_pay >= 0),
    net_pay NUMERIC(14,2) NOT NULL CHECK(net_pay >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','paid')),
    payment_date DATE,
    payment_reference VARCHAR(160),
    notes TEXT,
    created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(worker_id, pay_period)
  )`;
  return sql;
}
const money = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 999999999999 ? Math.round(n * 100) / 100 : null;
};
const period = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-01$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : null;
export async function GET(req: NextRequest) {
  const s = await session(req);
  if (!s) return NextResponse.json({ error: "Church Administrator or Super Admin access required." }, { status: 403 });
  try {
    const sql = await db();
    const p = req.nextUrl.searchParams.get("period");
    const records = p && period(p)
      ? await sql`SELECT * FROM church_payroll_records WHERE pay_period = ${p}::date ORDER BY worker_name ASC`
      : await sql`SELECT * FROM church_payroll_records ORDER BY pay_period DESC, worker_name ASC LIMIT 1000`;
    return NextResponse.json({ records }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (e) {
    console.error("Payroll load failed:", e);
    return NextResponse.json({ error: "Unable to load payroll records." }, { status: 500 });
  }
}
export async function POST(req: NextRequest) {
  const s = await session(req);
  if (!s || s.role !== "administrator") return NextResponse.json({ error: "Only Church Administrators can create payroll records." }, { status: 403 });
  try {
    const b = await req.json();
    const workerId = Number(b.worker_id), payPeriod = period(b.pay_period);
    const base = money(b.base_salary), allowances = money(b.allowances ?? 0), deductions = money(b.deductions ?? 0);
    const status = String(b.status || "draft"), paymentDate = String(b.payment_date || ""), reference = String(b.payment_reference || "").trim(), notes = String(b.notes || "").trim();
    if (!Number.isSafeInteger(workerId) || workerId < 1 || !payPeriod || base === null || allowances === null || deductions === null || status !== "draft" || paymentDate || reference || notes.length > 3000) return NextResponse.json({ error: "Check the worker, pay period, amounts and payment details." }, { status: 400 });
    const gross = Math.round((base + allowances) * 100) / 100, net = Math.round((gross - deductions) * 100) / 100;
    if (net < 0) return NextResponse.json({ error: "Deductions cannot exceed gross pay." }, { status: 400 });
    if (status === "paid" && (!paymentDate || !reference)) return NextResponse.json({ error: "A payment date and payment reference are required before marking payroll as paid." }, { status: 400 });
    const sql = await db();
    const workers = await sql`SELECT id, full_name, department, position_title, worker_type, status FROM church_worker_records WHERE id = ${workerId}`;
    const worker = workers[0];
    if (!worker || worker.worker_type !== "staff" || worker.status === "inactive") return NextResponse.json({ error: "Payroll can only be assigned to an existing, non-inactive staff member." }, { status: 400 });
    const rows = await sql`INSERT INTO church_payroll_records(worker_id,worker_name,department,position_title,pay_period,base_salary,allowances,deductions,gross_pay,net_pay,status,payment_date,payment_reference,notes,created_by)
      VALUES(${workerId},${worker.full_name},${worker.department},${worker.position_title},${payPeriod}::date,${base},${allowances},${deductions},${gross},${net},${status},${paymentDate || null},${reference || null},${notes || null},${s.sub})
      RETURNING id`;
    return NextResponse.json({ ok: true, id: rows[0]?.id });
  } catch (e: any) {
    if (e?.code === "23505") return NextResponse.json({ error: "A payroll record already exists for this worker and month." }, { status: 409 });
    console.error("Payroll create failed:", e);
    return NextResponse.json({ error: "Unable to create payroll record." }, { status: 500 });
  }
}
export async function PATCH(req: NextRequest) {
  const s = await session(req);
  if (!s || s.role !== "administrator") return NextResponse.json({ error: "Only Church Administrators can update payroll records." }, { status: 403 });
  try {
    const b = await req.json(), id = Number(b.id);
    const status = String(b.status || ""), paymentDate = String(b.payment_date || ""), reference = String(b.payment_reference || "").trim(), notes = String(b.notes || "").trim();
    if (!Number.isSafeInteger(id) || id < 1 || !["draft","approved","paid"].includes(status) || reference.length > 160 || notes.length > 3000 || (paymentDate && !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate)) || (status === "paid" && (!paymentDate || !reference))) return NextResponse.json({ error: "Invalid status or payment details. Paid records require a date and reference." }, { status: 400 });
    const sql = await db();
    const existing = await sql`SELECT status FROM church_payroll_records WHERE id=${id}`;
    if (!existing.length) return NextResponse.json({ error: "Payroll record not found." }, { status: 404 });
    const current = String(existing[0].status);
    const allowed = current === "draft" ? status === "approved" : current === "approved" ? status === "paid" : false;
    if (!allowed) return NextResponse.json({ error: "Payroll must move from Draft to Approved, then Approved to Paid. Paid records cannot be reversed." }, { status: 409 });
    if (status !== "paid" && (paymentDate || reference)) return NextResponse.json({ error: "Payment details can only be recorded when marking payroll as paid." }, { status: 400 });
    const rows = await sql`UPDATE church_payroll_records SET status=${status},payment_date=${paymentDate || null},payment_reference=${reference || null},notes=${notes || null},updated_at=NOW() WHERE id=${id} AND status=${current} RETURNING id`;
    if (!rows.length) return NextResponse.json({ error: "Payroll record changed. Refresh and try again." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("Payroll update failed:", e);
    return NextResponse.json({ error: "Unable to update payroll record." }, { status: 500 });
  }
}
