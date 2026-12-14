"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function MemberPodcastsPage() {
  const [episodes,setEpisodes] = useState([]);
  const [error,setError] = useState("");
  useEffect(() => {
    fetch("/api/member/me",{cache:"no-store"})
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not load podcasts.");
        setEpisodes(data.episodes || []);
      })
      .catch(error => setError(error.message));
  },[]);
  return (
    <main style={{maxWidth:760,margin:"0 auto",padding:"32px 20px",fontFamily:"Arial,sans-serif",color:"#203f78"}}>
      <Link href="/member" style={{color:"inherit"}}>← Member home</Link>
      <p style={{letterSpacing:2,fontSize:12,fontWeight:700,marginTop:32}}>GOSHEN MINISTRIES · MEMBER COMMUNITY</p>
      <h1 style={{fontFamily:"Georgia,serif",fontSize:38}}>Podcasts & Messages</h1>
      <p>Listen to sermons, teachings and conversations from Goshen Ministries.</p>
      {error && <p role="alert">{error}</p>}
      {!episodes.length && !error && <p>Loading published episodes…</p>}
      {episodes.map(episode => (
        <article key={episode.id} style={{marginTop:18,padding:20,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
          <h2 style={{fontFamily:"Georgia,serif"}}>{episode.title}</h2>
          <p>{episode.speaker || "Goshen Ministries, Adenta Branch"}</p>
          {episode.description && <p>{episode.description}</p>}
          {episode.audio_url && <audio controls preload="none" src={episode.audio_url} style={{width:"100%"}} />}
          {episode.external_url && <a href={episode.external_url} target="_blank" rel="noreferrer">Listen to episode</a>}
        </article>
      ))}
    </main>
  );
}
