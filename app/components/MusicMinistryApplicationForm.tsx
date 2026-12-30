"use client";

import { FormEvent, useState } from "react";
import { CheckCircle2, Send } from "lucide-react";

const positions = ["Keyboardist", "Drummer", "Bassist / Guitarist", "Lead Vocalist", "Backup Vocalist", "Sound Engineer", "Media / Live Production"];

export default function MusicMinistryApplicationForm() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus(null);
    const data = new FormData(event.currentTarget);
    const payload = Object.fromEntries(data.entries());
    try {
      const response = await fetch("/api/music-ministry/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Submission failed.");
      setStatus({ kind: "success", text: result.message });
      event.currentTarget.reset();
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return <form className="musicApplicationForm" onSubmit={submit}>
    <div className="musicFormGrid">
      <label>Full name *<input name="full_name" autoComplete="name" required maxLength={200} placeholder="Your full name" /></label>
      <label>Email address *<input name="email" type="email" autoComplete="email" required maxLength={255} placeholder="you@example.com" /></label>
      <label>Phone / WhatsApp *<input name="phone" type="tel" autoComplete="tel" required maxLength={40} placeholder="+233..." /></label>
      <label>Position applying for *<select name="position" required defaultValue=""><option value="" disabled>Select a position</option>{positions.map(position => <option key={position}>{position}</option>)}</select></label>
      <label>Experience level *<select name="experience" required defaultValue=""><option value="" disabled>Select your experience</option><option>Beginner</option><option>Intermediate</option><option>Experienced</option><option>Professional</option></select></label>
      <label>Availability *<select name="availability" required defaultValue=""><option value="" disabled>Select availability</option><option>Available for weekly rehearsals and services</option><option>Weekends only</option><option>Limited availability — discuss with me</option></select></label>
      <label className="musicFullWidth">Tell us about your skills and ministry experience<textarea name="message" rows={5} maxLength={3000} placeholder="Instruments you play, years of experience, previous service, links to performance samples (optional)..." /></label>
    </div>
    <p className="musicPrivacy">Your details will be used by the Goshen Ministries team to review this application and contact you.</p>
    {status && <p className={status.kind === "success" ? "musicFormSuccess" : "musicFormError"} role="status">{status.kind === "success" && <CheckCircle2 size={18}/>} {status.text}</p>}
    <button className="musicSubmit" type="submit" disabled={busy}>{busy ? "Submitting..." : "Submit application"} <Send size={16}/></button>
  </form>;
}
