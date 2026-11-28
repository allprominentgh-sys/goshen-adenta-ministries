"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Copy, ShieldCheck, UserPlus } from "lucide-react";

export default function MediaAccountPage() {
  const [name, setName] = useState("Media Department");
  const [email, setEmail] = useState("media@goshen-adenta.com");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCode("");
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create account.");
      setCode(data.setupCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account creation failed.");
    } finally {
      setBusy(false);
    }
  }

  const field: React.CSSProperties = {
    width: "100%", height: 48, border: "1px solid #e2d8d4",
    borderRadius: 4, background: "#fff", padding: "0 13px",
    fontSize: 14, color: "#302a30",
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f7f2ee", padding: "32px 18px", color: "#302a30" }}>
      <div style={{ maxWidth: 620, margin: "0 auto" }}>
        <Link href="/admin" style={{ display: "inline-flex", gap: 8, alignItems: "center", color: "#72556a", textDecoration: "none", fontSize: 13, marginBottom: 28 }}>
          <ArrowLeft size={16} /> Back to Admin
        </Link>
        <section style={{ background: "#fffdfa", border: "1px solid #e7ddd7", borderRadius: 10, padding: "clamp(22px,5vw,40px)" }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", color: "#94744f", fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>
            <ShieldCheck size={18} /> SUPER ADMIN ONLY
          </div>
          <h1 style={{ fontFamily: "Georgia,serif", fontSize: 40, fontWeight: 500 }}>Create media account</h1>
          <p style={{ color: "#766e75", fontSize: 14, lineHeight: 1.7 }}>
            The team will create its own password at first login. A one-time setup code is generated and shown only once.
          </p>
          <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
            <label htmlFor="media-account-name">Account name</label>
            <input id="media-account-name" style={field} value={name} onChange={(event) => setName(event.target.value)} required />
            <label htmlFor="media-account-email">Email address</label>
            <input id="media-account-email" style={field} type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <button disabled={busy} type="submit" className="mediaAuthSubmit" style={{ marginTop: 12 }}>
              <UserPlus size={17} /> {busy ? "Creating…" : "Create Media Account"}
            </button>
          </form>
          {error && <p role="alert" className="mediaAuthError">{error}</p>}
          {code && (
            <div style={{ marginTop: 22, padding: 16, background: "#f5eee8", border: "1px solid #d9c7b0", borderRadius: 6 }}>
              <strong style={{ display: "block", marginBottom: 8 }}>One-time setup code</strong>
              <code style={{ display: "block", overflowWrap: "anywhere", fontSize: 14 }}>{code}</code>
              <button type="button" onClick={() => { navigator.clipboard.writeText(code); setCopied(true); }} style={{ marginTop: 12, padding: "9px 14px", background: "#50394d", color: "#fff", border: 0, borderRadius: 4, display: "inline-flex", gap: 8 }}>
                <Copy size={15} /> {copied ? "Copied" : "Copy setup code"}
              </button>
              <p style={{ fontSize: 12, lineHeight: 1.6, color: "#766e75", marginTop: 12 }}>
                Send this code securely to the Media Department. It expires in 24 hours and can only be used once. Setup page: /media/first-login
              </p>
            </div>
          )}
          <p style={{ fontSize: 11, color: "#8b7e83", marginTop: 20 }}>
            Media role only. This account cannot access general administration or create staff accounts.
          </p>
        </section>
      </div>
    </main>
  );
}
