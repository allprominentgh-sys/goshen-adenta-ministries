"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function MemberRadioPage() {
  const [radio,setRadio] = useState(null);
  const [error,setError] = useState("");
  useEffect(() => {
    fetch("/api/member/radio",{cache:"no-store"})
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Radio information is not available yet.");
        setRadio(data.radio || null);
      })
      .catch(error => setError(error.message));
  },[]);
  return (
    <main style={{maxWidth:760,margin:"0 auto",padding:"32px 20px",fontFamily:"Arial,sans-serif",color:"#203f78"}}>
      <Link href="/member" style={{color:"inherit"}}>← Member home</Link>
      <p style={{letterSpacing:2,fontSize:12,fontWeight:700,marginTop:32}}>GOSHEN MINISTRIES · MEMBER COMMUNITY</p>
      <h1 style={{fontFamily:"Georgia,serif",fontSize:38}}>Listen Live</h1>
      <p>Listen to the church radio broadcast and stay connected wherever you are.</p>
      {error ? <p>{error}</p> : radio ? (
        <section style={{marginTop:24,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
          <h2 style={{fontFamily:"Georgia,serif"}}>{radio.station_name || "Goshen Ministries Radio"}</h2>
          <p>{radio.is_live ? "Live broadcast" : "Radio stream"}</p>
          {radio.stream_url && <audio controls preload="none" src={radio.stream_url} style={{width:"100%"}} />}
        </section>
      ) : <p>Loading radio information…</p>}
    </main>
  );
}
