"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Church, LockKeyhole } from "lucide-react";
import styles from "./staff-login.module.css";

type Props = {
  title: string;
  description: string;
  endpoint: string;
  destination: string;
};

export default function StaffLogin({ title, description, endpoint, destination }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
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
          <label>Email address
            <input type="email" autoComplete="username" value={email}
              onChange={event => setEmail(event.target.value)} required maxLength={255}
              placeholder="Enter your staff email" />
          </label>
          <label>Password
            <input type="password" autoComplete="current-password" value={password}
              onChange={event => setPassword(event.target.value)} required maxLength={200}
              placeholder="Enter your password" />
          </label>
          {error && <div className={styles.error} role="alert">{error}</div>}
          <button type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in securely"}</button>
        </form>
        <small className={styles.foot}>Authorised church personnel only · <Link href="/">Return to website</Link></small>
      </section>
    </main>
  );
}
