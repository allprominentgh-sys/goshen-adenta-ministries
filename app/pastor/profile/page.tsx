"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, CalendarDays, Mail, ShieldCheck, UserRound } from "lucide-react";
import "../pastor.css";

type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
};

export default function PastorProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/pastor/profile", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load profile.");
        if (active) setProfile(data.profile);
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : "Unable to load profile.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="pastorShell">
      <header className="pastorTop">
        <Link href="/pastor">GOSHEN MINISTRIES <span>ADENTA BRANCH</span></Link>
        <Link href="/pastor" className="pastorLogout"><ArrowLeft size={15} style={{ verticalAlign: "middle" }} /> Pastor workspace</Link>
      </header>
      <section className="pastorHero">
        <div className="pastorEyebrow">PASTOR ACCOUNT</div>
        <h1>Pastor profile</h1>
        <p>Your official staff identity and account information for Goshen Ministries, Adenta Branch.</p>
        <div className="pastorReadOnly">PERSONAL ACCOUNT · AUTHORISED PASTOR ACCESS</div>
      </section>
      <section className="pastorSection">
        <h2>Profile information</h2>
        {loading ? <p className="pastorLoading">Loading profile…</p> : error ? <p className="pastorMessage" role="alert">{error}</p> : profile ? (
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
        <p className="pastorMuted" style={{marginTop:16}}>This page currently displays verified staff-account details. Biography, profile photograph and public ministry information can be added in a later step.</p>
      </section>
    </main>
  );
}
