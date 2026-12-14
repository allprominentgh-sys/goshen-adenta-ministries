"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarDays, Mail, Save, ShieldCheck, UserRound } from "lucide-react";
import "../pastor.css";

type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
  designation: string | null;
  biography: string | null;
  ministry_background: string | null;
  years_of_service: number | null;
  contact_phone: string | null;
};

export default function PastorProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ designation: "", biography: "", ministry_background: "", years_of_service: "", contact_phone: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/pastor/profile", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load profile.");
        if (!active) return;
        setProfile(data.profile);
        setForm({
          designation: data.profile.designation || "",
          biography: data.profile.biography || "",
          ministry_background: data.profile.ministry_background || "",
          years_of_service: data.profile.years_of_service == null ? "" : String(data.profile.years_of_service),
          contact_phone: data.profile.contact_phone || "",
        });
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Unable to load profile."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/pastor/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save profile.");
      setNotice("Your ministry profile has been saved.");
      const refreshed = await fetch("/api/pastor/profile", { cache: "no-store" });
      const latest = await refreshed.json();
      if (refreshed.ok) setProfile(latest.profile);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="pastorShell">
      <header className="pastorTop">
        <Link href="/pastor">GOSHEN MINISTRIES <span>ADENTA BRANCH</span></Link>
        <Link href="/pastor" className="pastorLogout"><ArrowLeft size={15} style={{ verticalAlign: "middle" }} /> Pastor workspace</Link>
      </header>
      <section className="pastorHero">
        <div className="pastorEyebrow">PASTOR ACCOUNT</div>
        <h1>Pastor profile</h1>
        <p>Manage your ministry biography and contact information for Goshen Ministries, Adenta Branch.</p>
        <div className="pastorReadOnly">ACCOUNT IDENTITY · PASTOR-ONLY PROFILE EDITING</div>
      </section>
      <section className="pastorSection">
        <h2>Official account</h2>
        {loading ? <p className="pastorLoading">Loading profile…</p> : error && !profile ? <p className="pastorMessage" role="alert">{error}</p> : profile ? (
          <div className="pastorProfileCard">
            <div className="pastorProfileAvatar"><UserRound size={38}/></div>
            <div className="pastorProfileIdentity">
              <span className="pastorEyebrow">HEAD PASTOR</span>
              <h2>{profile.full_name}</h2>
              <p><Mail size={16}/> {profile.email}</p>
              <span className="pastorProfileStatus"><BadgeCheck size={15}/> {profile.is_active ? "Active account" : "Inactive account"}</span>
            </div>
            <div className="pastorProfileDetails">
              <div><ShieldCheck size={17}/><span><small>Account role</small><b>Pastor</b></span></div>
              <div><CalendarDays size={17}/><span><small>Account created</small><b>{new Date(profile.created_at).toLocaleDateString("en-GB", {day:"numeric",month:"long",year:"numeric"})}</b></span></div>
              <div><CalendarDays size={17}/><span><small>Last sign-in</small><b>{profile.last_login_at ? new Date(profile.last_login_at).toLocaleString("en-GB") : "Not recorded"}</b></span></div>
            </div>
          </div>
        ) : null}
      </section>
      <section className="pastorSection">
        <h2>Ministry profile</h2>
        <p className="pastorMuted">These details are separate from your protected login identity. Your name, login email, role and account status cannot be changed here.</p>
        {profile && <form className="pastorForm" onSubmit={saveProfile}>
          <label>Ministry designation
            <input value={form.designation} maxLength={160} onChange={e => setForm({...form, designation:e.target.value})} placeholder="e.g. Head Pastor"/>
          </label>
          <label>Contact phone
            <input type="tel" value={form.contact_phone} maxLength={40} onChange={e => setForm({...form, contact_phone:e.target.value})} placeholder="Ministry contact number"/>
          </label>
          <label>Years of ministry service
            <input type="number" min="0" max="80" step="1" value={form.years_of_service} onChange={e => setForm({...form, years_of_service:e.target.value})} placeholder="Years of service"/>
          </label>
          <label>Biography
            <textarea value={form.biography} maxLength={5000} rows={5} onChange={e => setForm({...form, biography:e.target.value})} placeholder="Write a brief pastoral biography…"/>
          </label>
          <label>Ministry background
            <textarea value={form.ministry_background} maxLength={5000} rows={5} onChange={e => setForm({...form, ministry_background:e.target.value})} placeholder="Describe ministry experience, training and service…"/>
          </label>
          {error && <p className="pastorMessage" role="alert">{error}</p>}
          {notice && <p className="pastorMessage" role="status">{notice}</p>}
          <button className="pastorPrimaryButton" type="submit" disabled={saving}>
            <Save size={16}/> {saving ? "Saving…" : "Save ministry profile"}
          </button>
        </form>}
        <p className="pastorMuted" style={{marginTop:16}}>Profile photograph upload is not included yet. I did not connect an unverified image-storage service or store image files in the database.</p>
      </section>
    </main>
  );
}
