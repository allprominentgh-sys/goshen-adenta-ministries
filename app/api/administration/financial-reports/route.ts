import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { readAdminSession } from "@/lib/auth";

export const runtime = "nodejs";

const validDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

export async function GET(req: NextRequest) {
  const session = await readAdminSession(req.cookies.get("goshen_admin_session")?.value);
  if (!session || !["administrator", "super_admin"].includes(session.role)) {
    return NextResponse.json({ error: "Church Administrator or Super Admin access required." }, { status: 403 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const start = req.nextUrl.searchParams.get("start") || today.slice(0, 4) + "-01-01";
  const end = req.nextUrl.searchParams.get("end") || today;
  if (!validDate(start) || !validDate(end) || start > end) {
    return NextResponse.json({ error: "Enter a valid date range. Start date must not be after end date." }, { status: 400 });
  }

  try {
    const sql = getDb();
    await sql`CREATE TABLE IF NOT EXISTS church_finance_income (
      id BIGSERIAL PRIMARY KEY, entry_date DATE NOT NULL,
      category VARCHAR(30) NOT NULL CHECK(category IN ('tithe','offering','donation','fundraising','other')),
      amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
      payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
      giving_record_id BIGINT, reference VARCHAR(120), description VARCHAR(500),
      recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS church_expenditure_records (
      id BIGSERIAL PRIMARY KEY, expense_date DATE NOT NULL,
      category VARCHAR(40) NOT NULL CHECK(category IN ('utilities','maintenance','supplies','transport','welfare','events','salary','vendor','other')),
      payee VARCHAR(160) NOT NULL, description VARCHAR(1000) NOT NULL,
      amount NUMERIC(14,2) NOT NULL CHECK(amount>0),
      payment_method VARCHAR(30) NOT NULL CHECK(payment_method IN ('cash','mobile_money','bank_transfer','cheque','other')),
      status VARCHAR(20) NOT NULL DEFAULT 'requested' CHECK(status IN ('requested','approved','rejected','paid')),
      receipt_reference VARCHAR(180), payment_reference VARCHAR(180), payment_date DATE,
      decision_note VARCHAR(1000),
      recorded_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      updated_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS church_worker_records (
      id BIGSERIAL PRIMARY KEY, full_name VARCHAR(160) NOT NULL,
      worker_type VARCHAR(20) NOT NULL CHECK(worker_type IN ('staff','volunteer')),
      department VARCHAR(120) NOT NULL, position_title VARCHAR(120) NOT NULL,
      phone VARCHAR(40), email VARCHAR(254), start_date DATE,
      status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK(status IN ('active','on_leave','inactive')),
      notes TEXT, created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS church_payroll_records (
      id BIGSERIAL PRIMARY KEY,
      worker_id BIGINT NOT NULL REFERENCES church_worker_records(id) ON DELETE RESTRICT,
      worker_name VARCHAR(160) NOT NULL, department VARCHAR(120) NOT NULL,
      position_title VARCHAR(120) NOT NULL, pay_period DATE NOT NULL,
      base_salary NUMERIC(14,2) NOT NULL CHECK(base_salary>=0),
      allowances NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(allowances>=0),
      deductions NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK(deductions>=0),
      gross_pay NUMERIC(14,2) NOT NULL CHECK(gross_pay>=0),
      net_pay NUMERIC(14,2) NOT NULL CHECK(net_pay>=0),
      status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','paid')),
      payment_date DATE, payment_reference VARCHAR(160), notes TEXT,
      created_by UUID REFERENCES admin_users(id) ON DELETE SET NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(worker_id,pay_period)
    )`;
    await sql`ALTER TABLE church_finance_income ADD COLUMN IF NOT EXISTS giving_record_id BIGINT`;
    const [income, expenses, payroll, monthly] = await Promise.all([
      sql`SELECT COALESCE(SUM(amount),0)::numeric(14,2) AS total, COUNT(*)::int AS count
          FROM church_finance_income WHERE entry_date BETWEEN ${start}::date AND ${end}::date`,
      sql`SELECT
          COALESCE(SUM(amount),0)::numeric(14,2) AS recorded_total,
          COALESCE(SUM(amount) FILTER (WHERE status='requested'),0)::numeric(14,2) AS requested,
          COALESCE(SUM(amount) FILTER (WHERE status='approved'),0)::numeric(14,2) AS approved,
          COALESCE(SUM(amount) FILTER (WHERE status='rejected'),0)::numeric(14,2) AS rejected,
          COALESCE(SUM(amount) FILTER (WHERE status='paid' AND payment_date BETWEEN ${start}::date AND ${end}::date),0)::numeric(14,2) AS paid,
          COUNT(*)::int AS count
          FROM church_expenditure_records WHERE expense_date BETWEEN ${start}::date AND ${end}::date`,
      sql`SELECT
          COALESCE(SUM(net_pay),0)::numeric(14,2) AS net_total,
          COALESCE(SUM(net_pay) FILTER (WHERE status='draft'),0)::numeric(14,2) AS draft,
          COALESCE(SUM(net_pay) FILTER (WHERE status='approved'),0)::numeric(14,2) AS approved,
          COALESCE(SUM(net_pay) FILTER (WHERE status='paid' AND payment_date BETWEEN ${start}::date AND ${end}::date),0)::numeric(14,2) AS paid,
          COALESCE(SUM(gross_pay),0)::numeric(14,2) AS gross_total,
          COUNT(*)::int AS count
          FROM church_payroll_records WHERE pay_period BETWEEN date_trunc('month', ${start}::date)::date AND date_trunc('month', ${end}::date)::date`,
      sql`WITH months AS (
          SELECT generate_series(date_trunc('month', ${start}::date), date_trunc('month', ${end}::date), interval '1 month') AS month
        ), income AS (
          SELECT date_trunc('month',entry_date) AS month, SUM(amount) AS amount
          FROM church_finance_income WHERE entry_date BETWEEN ${start}::date AND ${end}::date GROUP BY 1
        ), expense AS (
          SELECT date_trunc('month',payment_date) AS month, SUM(amount) AS amount
          FROM church_expenditure_records WHERE status='paid' AND payment_date BETWEEN ${start}::date AND ${end}::date GROUP BY 1
        ), wages AS (
          SELECT date_trunc('month',payment_date) AS month, SUM(net_pay) AS amount
          FROM church_payroll_records WHERE status='paid' AND payment_date BETWEEN ${start}::date AND ${end}::date GROUP BY 1
        )
        SELECT to_char(months.month,'YYYY-MM') AS month,
          COALESCE(income.amount,0)::numeric(14,2) AS income,
          COALESCE(expense.amount,0)::numeric(14,2) AS paid_expenditure,
          COALESCE(wages.amount,0)::numeric(14,2) AS paid_payroll
        FROM months LEFT JOIN income USING(month) LEFT JOIN expense USING(month) LEFT JOIN wages USING(month)
        ORDER BY months.month`
    ]);

    const i = income[0], e = expenses[0], p = payroll[0];
    const paidOutflows = Number(e.paid) + Number(p.paid);
    return NextResponse.json({
      period: { start, end },
      income: i,
      expenditure: e,
      payroll: p,
      operating: {
        paid_expenditure_and_payroll: paidOutflows.toFixed(2),
        balance_after_paid_costs: (Number(i.total) - paidOutflows).toFixed(2)
      },
      monthly
    }, { headers: { "Cache-Control": "no-store, private" } });
  } catch (error) {
    console.error("Financial report failed:", error);
    return NextResponse.json({ error: "Unable to generate financial report. Ensure the financial modules have been initialized." }, { status: 500 });
  }
}
