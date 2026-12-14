"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function MemberProfilePage() {
  const [member,setMember] = useState(null);
  const [error,setError] = useState("");
  useEffect(() => {
    fetch("/api/member/me",{cache:"no-store"})
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load member profile.");
        setMember(data.member || null);
      })
      .catch(error => setError(error.message));
  },[]);
  return (
    <main style={{maxWidth:760,margin:"0 auto",padding:"32px 20px",fontFamily:"Arial,sans-serif",color:"#203f78"}}>
      <Link href="/member" style={{color:"inherit"}}>← Member home</Link>
      <p style={{letterSpacing:2,fontSize:12,fontWeight:700,marginTop:32}}>GOSHEN MINISTRIES · MEMBER COMMUNITY</p>
      <h1 style={{fontFamily:"Georgia,serif",fontSize:38}}>My Profile</h1>
      {error && <p role="alert">{error}</p>}
      {!member && !error && <p>Loading your profile…</p>}
      {member && <section style={{marginTop:24,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
        <h2 style={{fontFamily:"Georgia,serif"}}>{member.name}</h2>
        <p>Your member profile and account details.</p>
      </section>}
    </main>
  );
}
