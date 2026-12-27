"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Church, LockKeyhole, Eye, EyeOff } from "lucide-react";
import styles from "./staff-login.module.css";

type Props = {
  title: string;
  description: string;
  endpoint: string;
  destination: string;
  identifierLabel?: string;
};

export default function StaffLogin({ title, description, endpoint, destination, identifierLabel = "Email address" }: Props) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isUsername = identifierLabel.toLowerCase() === "username";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [isUsername ? "username" : "email"]: identifier, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to sign in.");
      window.location.replace(destination);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed.");
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <Link className={styles.brand} href="/">
          <span className={styles.mark}><Church size={23} /></span>
          <b>GOSHEN MINISTRIES<small>ADENTA BRANCH</small></b>
        </Link>
        <div className={styles.eyebrow}><LockKeyhole size={15} /> SECURE STAFF ACCESS</div>
        <h1>{title}</h1>
        <p className={styles.description}>{description}</p>
        <form onSubmit={submit}>
          <label>{identifierLabel}
            <input type={isUsername ? "text" : "email"} autoComplete="username" value={identifier}
              onChange={event => setIdentifier(event.target.value)} required maxLength={255}
              placeholder={isUsername ? "Enter your username" : "Enter your staff email"} />
          </label>
          <label>Password
            <span className={styles.passwordField}>
              <input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password}
                onChange={event => setPassword(event.target.value)} required maxLength={200}
                placeholder="Enter your password" />
              <button className={styles.passwordToggle} type="button"
                onClick={() => setShowPassword(value => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword} title={showPassword ? "Hide password" : "Show password"}>
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </span>
          </label>
          {error && <div className={styles.error} role="alert">{error}</div>}
          <button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
        </form>
        <small className={styles.foot}>Authorised church personnel only · <Link href="/">Return to website</Link></small>
      </section>
    </main>
  );
}
