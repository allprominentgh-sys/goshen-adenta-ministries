"use client";

import { FormEvent, useState } from "react";
import { Church, LockKeyhole } from "lucide-react";
import Link from "next/link";

type StaffRole = "super_admin" | "administrator" | "media" | "pastor";

const workspaceOptions: { role: StaffRole; label: string }[] = [
  { role: "super_admin", label: "Admin" },
  { role: "administrator", label: "Administration" },
  { role: "media", label: "Media" },
  { role: "pastor", label: "Pastor" },
];

function destinationForRole(role: string, requestedNext: string | null) {
  const destinations: Record<StaffRole, string> = {
    super_admin: "/admin",
    administrator: "/administration",
    media: "/media",
    pastor: "/pastor",
  };

  const fallback = destinations[role as StaffRole] || "/";

  if (!requestedNext || !requestedNext.startsWith("/") || requestedNext.startsWith("//")) {
    return fallback;
  }

  if (role === "super_admin") {
    return requestedNext === "/admin" || requestedNext.startsWith("/admin/")
      ? requestedNext
      : fallback;
  }

  if (role === "administrator") {
    return requestedNext === "/administration" ||
      requestedNext.startsWith("/administration/")
      ? requestedNext
      : fallback;
  }

  if (role === "media") {
    return requestedNext === "/media" || requestedNext.startsWith("/media/")
      ? requestedNext
      : fallback;
  }

  if (role === "pastor") {
    return requestedNext === "/pastor" || requestedNext.startsWith("/pastor/")
      ? requestedNext
      : fallback;
  }

  return fallback;
}

export default function AdminLogin() {
  const [selectedRole, setSelectedRole] = useState<StaffRole>("super_admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to sign in.");
      }

      if (data.role !== selectedRole) {
        throw new Error("This account is not authorised for the selected workspace. Choose the correct tab and try again.");
      }

      const requestedNext = new URLSearchParams(window.location.search).get("next");
      window.location.replace(destinationForRole(data.role, requestedNext));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <main className="authPage">
      <section className="authCard">
        <Link className="authBrand" href="/">
          <span><Church /></span>
          <b>
            GOSHEN MINISTRIES
            <small>ADENTA BRANCH</small>
          </b>
        </Link>

        <div className="authEyebrow">
          <LockKeyhole size={15} />
          SECURE STAFF ACCESS
        </div>

        <h1>
          Welcome <em>back.</em>
        </h1>

        <p>Choose your authorised workspace, then sign in with your staff account.</p>

        <label className="workspaceSelectLabel" htmlFor="staff-workspace">
          Workspace
          <select
            id="staff-workspace"
            value={selectedRole}
            onChange={(e) => {
              setSelectedRole(e.target.value as StaffRole);
              setError("");
            }}
            style={{
              display: "block",
              width: "100%",
              marginTop: 9,
              padding: "16px 18px",
              border: "1px solid #eadfe7",
              borderRadius: 0,
              background: "#faf7f9",
              color: "#563b53",
              fontSize: 16,
              fontWeight: 600,
              outlineColor: "#8b6b85",
            }}
          >
            {workspaceOptions.map((option) => (
              <option key={option.role} value={option.role}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <form onSubmit={submit}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your staff email"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="Enter your password"
            />
          </label>

          {error && <div className="authError" role="alert">{error}</div>}

          <button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in to workspace"}
          </button>
        </form>

        <small className="authFoot">
          Authorised church personnel only ·{" "}
          <Link href="/">Return to website</Link>
        </small>
      </section>
    </main>
  );
}
