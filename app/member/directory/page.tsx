"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, Users, Church, UserRound } from "lucide-react";

type Person = { id: number; full_name: string; department: string; position_title: string; worker_type: "staff" | "volunteer" };
export default function MemberDirectoryPage() {
  const [people, setPeople] = useState<Person[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/member/directory", { cache: "no-store" })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || "Unable to load directory."); setPeople(d.personnel || []); })
      .catch(e => setError(e instanceof Error ? e.message : "Unable to load directory."))
      .finally(() => setLoading(false));
  }, []);
  const filtered = useMemo(() => people.filter(p => [p.full_name, p.department, p.position_title].join(" ").toLowerCase().includes(query.toLowerCase())), [people, query]);
  const groups = useMemo(() => filtered.reduce<Record<string, Person[]>>((acc, p) => { (acc[p.department] ||= []).push(p); return acc; }, {}), [filtered]);
  return <main style={{ minHeight: "100svh", background: "#fbf9fc", color: "#281633", padding: "22px 16px 44px", fontFamily: "Arial,sans-serif" }}>
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Link href="/member/mobile-app" style={{ display: "inline-flex", alignItems: "center", gap: 7, color: "#650c9a", textDecoration: "none", fontWeight: 700, fontSize: 13 }}><ArrowLeft size={17}/> Back to Home</Link>
      <header style={{ margin: "25px 0 20px", padding: 22, borderRadius: 20, color: "white", background: "linear-gradient(125deg,#290541,#650c9a 68%,#a64dc7)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#f0d18c", fontSize: 10, letterSpacing: 1.5, fontWeight: 800 }}><Church size={17}/> GOSHEN MINISTRIES · ADENTA</div>
        <h1 style={{ font: "bold 29px Georgia,serif", margin: "13px 0 7px" }}>Church Personnel</h1>
        <p style={{ margin: 0, color: "#f0e4f6", fontSize: 13, lineHeight: 1.6 }}>Meet our pastors, ministry leaders, church workers and volunteers.</p>
      </header>
      <label style={{ display: "flex", alignItems: "center", gap: 9, background: "white", border: "1px solid #eee4f2", borderRadius: 12, padding: "0 13px" }}><Search size={18} color="#8a6a99"/><input aria-label="Search personnel" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name, role or department" style={{ width: "100%", border: 0, outline: 0, padding: "14px 0", fontSize: 14, background: "transparent" }}/></label>
      <p style={{ color: "#816e89", fontSize: 12, margin: "13px 2px 18px" }}>{people.length} active {people.length === 1 ? "person" : "people"} listed</p>
      {loading ? <p>Loading church personnel…</p> : error ? <p role="alert" style={{ color: "#a33b2b" }}>{error}</p> : filtered.length === 0 ? <div style={{ textAlign: "center", background: "white", padding: 28, borderRadius: 16, color: "#78677f" }}><Users size={30}/><h3 style={{ color: "#321244" }}>No personnel found</h3><p style={{ fontSize: 13 }}>{people.length ? "Try another search." : "The church administration has not published any active personnel records yet."}</p></div> :
      Object.entries(groups).map(([department, members]) => <section key={department} style={{ marginBottom: 22 }}>
        <h2 style={{ font: "bold 19px Georgia,serif", color: "#4d1769", margin: "0 0 10px" }}>{department}</h2>
        <div style={{ display: "grid", gap: 9 }}>{members.map(person => <article key={person.id} style={{ display: "flex", alignItems: "center", gap: 12, background: "white", border: "1px solid #eee6f1", borderRadius: 14, padding: 14 }}>
          <span style={{ width: 43, height: 43, flex: "0 0 43px", borderRadius: "50%", display: "grid", placeItems: "center", color: "#650c9a", background: "#f1e5f8" }}><UserRound size={21}/></span>
          <div><b style={{ fontSize: 14 }}>{person.full_name}</b><p style={{ margin: "4px 0 0", color: "#806d89", fontSize: 12 }}>{person.position_title}</p><small style={{ color: "#9b8aa2", fontSize: 10 }}>{person.worker_type === "staff" ? "Church staff" : "Volunteer"}</small></div>
        </article>)}</div>
      </section>)}
    </div>
  </main>;
}
