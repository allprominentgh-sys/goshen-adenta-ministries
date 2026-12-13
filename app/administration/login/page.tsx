
"use client";

import { FormEvent, useState } from "react";
import { Church, LockKeyhole, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function AdministrationLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginType, setLoginType] = useState<"super_admin" | "administrator">("administrator");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setBusy(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to sign in.");
      }

      if (data.role !== loginType) {
        await fetch("/api/admin/logout", { method: "POST" });
        throw new Error(loginType === "super_admin"
          ? "This account is not authorised as an Admin (Super Admin)."
          : "This account is not authorised as a Church Administrator.");
      }

      window.location.replace(loginType === "super_admin" ? "/admin" : "/administration");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Sign-in failed. Please try again."
      );

      setBusy(false);
    }
  }

  return (
    <main className="authPage">
      <section className="authCard">
        <Link className="authBrand" href="/">
          <span>
            <Church />
          </span>

          <b>
            GOSHEN
            <small>ADENTA MINISTRIES</small>
          </b>
        </Link>

        <div className="authEyebrow">
          <LockKeyhole size={15} />
          CHURCH ADMINISTRATION
        </div>

        <h1>
          Administration
          <br />
          <em>workspace.</em>
        </h1>

        <p>
          Sign in to manage church finances, membership,
          facilities, staff, records and administration.
        </p>

        <div className="authRoleSwitch" role="group" aria-label="Choose account type">
          <button type="button" className={loginType === "super_admin" ? "authRoleOption authRoleOptionActive" : "authRoleOption"} aria-pressed={loginType === "super_admin"} onClick={() => { setLoginType("super_admin"); setError(""); }}>Admin</button>
          <button type="button" className={loginType === "administrator" ? "authRoleOption authRoleOptionActive" : "authRoleOption"} aria-pressed={loginType === "administrator"} onClick={() => { setLoginType("administrator"); setError(""); }}>Administrator</button>
        </div>

        <form onSubmit={submit}>
          <label>
            Email address

            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="Enter your administration email"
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

          {error && (
            <div className="authError" role="alert">
              {error}
            </div>
          )}

          <button type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in to Administration"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </form>

        <small className="authFoot">
          Authorised Admins and Church Administrators only.
          {" "}
          <Link href="/">Return to website</Link>
        </small>
      </section>
    </main>
  );
}
