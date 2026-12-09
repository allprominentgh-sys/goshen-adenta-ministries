"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Users, RefreshCw, ShieldCheck } from "lucide-react";
import "./admin.css";

type Member = {
  id: string; member_number: string | null; first_name: string; last_name: string;
  email: string | null; phone: string | null; membership_status: string;
  joined_at: string | null; account_enabled: boolean; created_at: string;
};

const statuses = ["visitor", "new_member", "member", "inactive"];

export default function MemberDirectory() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    setLoading(true); setMessage("");
    try {
      const response = await fetch("/api/admin/members", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load members.");
      setMembers(data.members || []);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load members.");
    } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return members;
    return members.filter((member) => [
      member.first_name, member.last_name, member.email, member.phone, member.member_number
    ].some((value) => String(value || "").toLowerCase().includes(term)));
  }, [members, search]);

  async function update(member: Member, patch: { membership_status?: string; account_enabled?: boolean }) {
    setBusy(member.id); setMessage("");
    try {
      const response = await fetch("/api/admin/members", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: member.id,
          membership_status: patch.membership_status || member.membership_status,
          account_enabled: patch.account_enabled ?? member.account_enabled
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Member update failed.");
      setMembers(current => current.map(item => item.id === member.id
        ? { ...item, membership_status: data.member.membership_status, account_enabled: data.member.account_enabled }
        : item));
      setMessage("Member record updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Member update failed.");
    } finally { setBusy(""); }
  }

  return <main className="adminShell">
    <section className="adminMain" style={{ maxWidth: 1180, width: "100%", margin: "0 auto" }}>
      <header className="adminTop"><span>Administration / Membership records</span><Link href="/admin"><ArrowLeft size={15}/> Back to dashboard</Link></header>
      <div className="adminWelcome"><div><div className="eyebrow plum">CHURCH RECORDS</div><h1>Member <em>directory.</em></h1><p>Review membership details, update membership status and control member portal access.</p></div><span className="adminPill"><ShieldCheck size={14}/> ADMIN ACCESS</span></div>
      <div className="adminQuickGrid" style={{ marginBottom: 20 }}>
        <article className="adminQuickCard"><Users size={20}/><span><b>{members.length.toLocaleString("en-GH")} records</b><small>Members and registered visitors</small></span></article>
        <article className="adminQuickCard"><ShieldCheck size={20}/><span><b>{members.filter(m => m.account_enabled).length.toLocaleString("en-GH")} enabled</b><small>Accounts with portal access</small></span></article>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 8, flex: "1 1 260px", background: "#fff", border: "1px solid #e5dce2", padding: "0 12px" }}><Search size={17}/><input aria-label="Search members" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, phone or member number" style={{ border: 0, outline: 0, height: 46, width: "100%" }}/></label>
        <button type="button" onClick={load} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "0 16px" }}><RefreshCw size={15}/> Refresh</button>
      </div>
      {message && <p role="status" className="adminNotice">{message}</p>}
      {loading ? <p>Loading member records…</p> : filtered.length === 0 ? <p className="adminNotice">No matching member records were found.</p> :
        <div style={{ overflowX: "auto", background: "#fff", border: "1px solid #eee6e9" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760, fontSize: 12 }}>
            <thead><tr style={{ textAlign: "left", background: "#f5eff3" }}>{["Member", "Contact", "Status", "Portal access", "Joined"].map(label => <th key={label} style={{ padding: 14 }}>{label}</th>)}</tr></thead>
            <tbody>{filtered.map(member => <tr key={member.id} style={{ borderTop: "1px solid #eee6e9" }}>
              <td style={{ padding: 14 }}><b>{member.first_name} {member.last_name}</b><small style={{ display: "block", color: "#817681", marginTop: 4 }}>{member.member_number || "No member number"}</small></td>
              <td style={{ padding: 14 }}>{member.email || "—"}<small style={{ display: "block", color: "#817681", marginTop: 4 }}>{member.phone || "No phone"}</small></td>
              <td style={{ padding: 14 }}><select aria-label={"Membership status for " + member.first_name} value={member.membership_status} disabled={busy === member.id} onChange={e => update(member, { membership_status: e.target.value })}>{statuses.map(status => <option key={status} value={status}>{status.replace("_", " ")}</option>)}</select></td>
              <td style={{ padding: 14 }}><button type="button" disabled={busy === member.id} onClick={() => update(member, { account_enabled: !member.account_enabled })}>{member.account_enabled ? "Enabled · Disable" : "Disabled · Enable"}</button></td>
              <td style={{ padding: 14 }}>{member.joined_at ? new Date(member.joined_at).toLocaleDateString("en-GB") : "—"}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      <p style={{ color: "#817681", fontSize: 11, marginTop: 14 }}>Showing {filtered.length} of {members.length} records. Member passwords are never displayed or editable here.</p>
    </section>
  </main>;
}
