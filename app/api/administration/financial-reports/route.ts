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
    const [income, expenses, payroll, monthly] = await Promise.all([
      sql`SELECT COALESCE(SUM(amount),0)::numeric(14,2) AS total, COUNT(*)::int AS count
          FROM church_finance_income WHERE entry_date BETWEEN ${start}::date AND ${end}::date`,
      sql`SELECT
          COALESCE(SUM(amount),0)::numeric(14,2) AS recorded_total,
          COALESCE(SUM(amount) FILTER (WHERE status='requested'),0)::numeric(14,2) AS requested,
          COALESCE(SUM(amount) FILTER (WHERE status='approved'),0)::numeric(14,2) AS approved,
          COALESCE(SUM(amount) FILTER (WHERE status='rejected'),0)::numeric(14,2) AS rejected,
          COALESCE(SUM(amount) FILTER (WHERE status='paid'),0)::numeric(14,2) AS paid,
          COUNT(*)::int AS count
          FROM church_expenditure_records WHERE expense_date BETWEEN ${start}::date AND ${end}::date`,
      sql`SELECT
          COALESCE(SUM(net_pay),0)::numeric(14,2) AS net_total,
          COALESCE(SUM(net_pay) FILTER (WHERE status='draft'),0)::numeric(14,2) AS draft,
          COALESCE(SUM(net_pay) FILTER (WHERE status='approved'),0)::numeric(14,2) AS approved,
          COALESCE(SUM(net_pay) FILTER (WHERE status='paid'),0)::numeric(14,2) AS paid,
          COALESCE(SUM(gross_pay),0)::numeric(14,2) AS gross_total,
          COUNT(*)::int AS count
          FROM church_payroll_records WHERE pay_period BETWEEN date_trunc('month', ${start}::date)::date AND date_trunc('month', ${end}::date)::date`,
      sql`WITH months AS (
          SELECT generate_series(date_trunc('month', ${start}::date), date_trunc('month', ${end}::date), interval '1 month') AS month
        ), income AS (
          SELECT date_trunc('month',entry_date) AS month, SUM(amount) AS amount
          FROM church_finance_income WHERE entry_date BETWEEN ${start}::date AND ${end}::date GROUP BY 1
        ), expense AS (
          SELECT date_trunc('month',expense_date) AS month, SUM(amount) FILTER (WHERE status='paid') AS amount
          FROM church_expenditure_records WHERE expense_date BETWEEN ${start}::date AND ${end}::date GROUP BY 1
        ), wages AS (
          SELECT date_trunc('month',pay_period) AS month, SUM(net_pay) FILTER (WHERE status='paid') AS amount
          FROM church_payroll_records WHERE pay_period BETWEEN date_trunc('month', ${start}::date)::date AND date_trunc('month', ${end}::date)::date GROUP BY 1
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
