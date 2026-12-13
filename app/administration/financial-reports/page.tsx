"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Report = {
  period: { start: string; end: string };
  income: { total: string; count: number };
  expenditure: { recorded_total: string; requested: string; approved: string; rejected: string; paid: string; count: number };
  payroll: { gross_total: string; net_total: string; draft: string; approved: string; paid: string; count: number };
  operating: { paid_expenditure_and_payroll: string; balance_after_paid_costs: string };
  monthly: { month: string; income: string; paid_expenditure: string; paid_payroll: string }[];
};

const today = new Date().toISOString().slice(0, 10);
const money = (value: string | number) => Number(value || 0).toLocaleString("en-GH", { style: "currency", currency: "GHS", minimumFractionDigits: 2 });
const card: React.CSSProperties = { background: "#fff", border: "1px solid #e7dcdf", borderRadius: 14, padding: 18 };
const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", border: "1px solid #ded2d9", borderRadius: 8, padding: 10, font: "inherit", background: "#fff", color: "#2b1b29" };

export default function FinancialReportsPage() {
  const [start, setStart] = useState(today.slice(0, 4) + "-01-01");
  const [end, setEnd] = useState(today);
  const [report, setReport] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/administration/financial-reports?start=${start}&end=${end}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load financial report.");
      setReport(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load financial report.");
    } finally { setBusy(false); }
  }, [start, end]);

  useEffect(() => { load(); }, [load]);

  function exportCsv() {
    if (!report) return;
    const rows = [
      ["Goshen Adenta Ministries — Financial Summary"],
      ["Period", report.period.start, report.period.end],
      [],
      ["Section", "Metric", "Amount (GHS)", "Records"],
      ["Income", "Recorded income", report.income.total, report.income.count],
      ["Expenditure", "Requested", report.expenditure.requested, ""],
      ["Expenditure", "Approved", report.expenditure.approved, ""],
      ["Expenditure", "Rejected", report.expenditure.rejected, ""],
      ["Expenditure", "Paid", report.expenditure.paid, report.expenditure.count],
      ["Payroll", "Gross payroll", report.payroll.gross_total, ""],
      ["Payroll", "Net payroll", report.payroll.net_total, report.payroll.count],
      ["Payroll", "Draft", report.payroll.draft, ""],
      ["Payroll", "Approved", report.payroll.approved, ""],
      ["Payroll", "Paid", report.payroll.paid, ""],
      ["Operating", "Paid expenditure + payroll", report.operating.paid_expenditure_and_payroll, ""],
      ["Operating", "Balance after paid costs", report.operating.balance_after_paid_costs, ""],
      [],
      ["Month", "Income", "Paid expenditure", "Paid payroll"],
      ...report.monthly.map(m => [m.month, m.income, m.paid_expenditure, m.paid_payroll])
    ];
    const csv = rows.map(row => row.map(value => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `goshen-financial-report-${start}-to-${end}.csv`; anchor.click();
    URL.revokeObjectURL(url);
  }

  return <main style={{ minHeight: "100vh", background: "#f7f3f1", color: "#2b1b29", padding: "26px max(18px,5vw)" }}>
    <div style={{ maxWidth: 1150, margin: "0 auto" }}>
      <Link href="/administration" style={{ color: "#68445f", textDecoration: "none" }}>← Administration dashboard</Link>
      <header style={{ margin: "26px 0 20px" }}>
        <p style={{ color: "#80536f", fontSize: 11, fontWeight: 800, letterSpacing: 2 }}>CHURCH ADMINISTRATION · FINANCIAL MANAGEMENT</p>
        <h1 style={{ fontSize: 34, margin: "8px 0" }}>Church financial reports</h1>
        <p style={{ color: "#806d79", lineHeight: 1.6 }}>Consolidated view of reconciled income, expenditure and staff payroll. All figures are in Ghana cedis (GHS).</p>
      </header>

      <section style={{ ...card, background: "#f0e8ee", marginBottom: 16 }}>
        <b>How to read this report</b>
        <p style={{ margin: "6px 0 0", color: "#685565", lineHeight: 1.55 }}>Income comes from the Finance register, including Giving entries posted there. Requested, approved and rejected expenditure is grouped by expense date; draft and approved payroll is grouped by pay period. Paid expenditure and payroll are grouped by their actual payment dates. The operating balance is recorded income less payments made in the selected period; it is not a bank balance, cash reconciliation or audited financial statement.</p>
      </section>

      <section style={{ ...card, display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap", marginBottom: 16 }}>
        <label style={{ display: "grid", gap: 6, flex: "1 1 180px", fontWeight: 650 }}>Start date<input type="date" value={start} max={end} onChange={e => setStart(e.target.value)} style={field} /></label>
        <label style={{ display: "grid", gap: 6, flex: "1 1 180px", fontWeight: 650 }}>End date<input type="date" value={end} min={start} max={today} onChange={e => setEnd(e.target.value)} style={field} /></label>
        <button onClick={load} disabled={busy || !start || !end || start > end} style={{ background: "#542e4d", color: "#fff", border: 0, borderRadius: 9, padding: "11px 16px", fontWeight: 750 }}>{busy ? "Refreshing…" : "Refresh report"}</button>
        <button onClick={exportCsv} disabled={!report} style={{ background: "#fff", color: "#542e4d", border: "1px solid #d8c8d3", borderRadius: 9, padding: "11px 16px", fontWeight: 750 }}>Export CSV</button>
        <button onClick={() => window.print()} disabled={!report} style={{ background: "#fff", color: "#542e4d", border: "1px solid #d8c8d3", borderRadius: 9, padding: "11px 16px", fontWeight: 750 }}>Print report</button>
      </section>

      {error && <p role="alert" style={{ color: "#a33b2b" }}>{error}</p>}
      {busy && !report && <p>Loading financial report…</p>}
      {report && <>
        <p style={{ color: "#806d79", fontSize: 13 }}>Reporting period: {report.period.start} to {report.period.end}</p>
        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, marginBottom: 18 }}>
          <article style={card}><small>Recorded income</small><h2>{money(report.income.total)}</h2><small>{report.income.count} Finance entries</small></article>
          <article style={card}><small>Paid expenditure</small><h2>{money(report.expenditure.paid)}</h2><small>Of {money(report.expenditure.recorded_total)} recorded expenses</small></article>
          <article style={card}><small>Paid payroll</small><h2>{money(report.payroll.paid)}</h2><small>Net payroll · {report.payroll.count} records</small></article>
          <article style={card}><small>Balance after paid costs</small><h2 style={{ color: Number(report.operating.balance_after_paid_costs) < 0 ? "#a33b2b" : "#26734b" }}>{money(report.operating.balance_after_paid_costs)}</h2><small>Not a bank balance</small></article>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14, marginBottom: 18 }}>
          <article style={card}><h2 style={{ marginTop: 0 }}>Expenditure status</h2>{[["Requested",report.expenditure.requested],["Approved",report.expenditure.approved],["Rejected",report.expenditure.rejected],["Paid",report.expenditure.paid]].map(([label,value])=><p key={label as string} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span>{label}</span><b>{money(value as string)}</b></p>)}</article>
          <article style={card}><h2 style={{ marginTop: 0 }}>Payroll status</h2>{[["Draft",report.payroll.draft],["Approved",report.payroll.approved],["Paid",report.payroll.paid]].map(([label,value])=><p key={label as string} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}><span>{label}</span><b>{money(value as string)}</b></p>)}<p style={{ borderTop: "1px solid #eadfe5", paddingTop: 10 }}>Gross payroll: <b>{money(report.payroll.gross_total)}</b></p></article>
        </section>

        <section style={card}>
          <h2 style={{ marginTop: 0 }}>Monthly breakdown (paid costs by payment date)</h2>
          <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
            <thead><tr>{["Month","Income","Paid expenditure","Paid payroll","Balance"].map(x=><th key={x} style={{ padding: 10, borderBottom: "1px solid #e7dcdf" }}>{x}</th>)}</tr></thead>
            <tbody>{report.monthly.map(row=><tr key={row.month}>{[row.month,money(row.income),money(row.paid_expenditure),money(row.paid_payroll),money(Number(row.income)-Number(row.paid_expenditure)-Number(row.paid_payroll))].map((v,i)=><td key={i} style={{ padding: 10, borderBottom: "1px solid #f0e8ee" }}>{v}</td>)}</tr>)}</tbody>
          </table></div>
        </section>
      </>}
    </div>
  </main>;
}
