"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function MemberBiblePage() {
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState("");
  const [prayer, setPrayer] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/member/daily-scripture", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load daily scripture.");
        setEntries(data.entries || []);
      })
      .catch(error => setError(error.message));
  }, []);

  async function sendPrayer(event) {
    event.preventDefault();
    setSending(true);
    setMessage("");
    try {
      const response = await fetch("/api/member/care", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "prayer", request: prayer })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to send prayer request.");
      setMessage(data.message || "Your prayer request has been sent privately to the pastoral team.");
      setPrayer("");
    } catch (error) {
      setMessage(error.message || "Unable to send prayer request.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main style={{maxWidth:760,margin:"0 auto",padding:"32px 20px 56px",fontFamily:"Arial,sans-serif",color:"#203f78"}}>
      <Link href="/member" style={{color:"inherit"}}>← Member home</Link>
      <p style={{letterSpacing:2,fontSize:12,fontWeight:700,marginTop:32}}>GOSHEN MINISTRIES · MEMBER COMMUNITY</p>
      <h1 style={{fontFamily:"Georgia,serif",fontSize:38}}>Daily Scripture</h1>
      <p>Read the Bible passage and reflections prepared by the Head Pastor.</p>
      {error && <p role="alert" style={{color:"#a33"}}>{error}</p>}
      {!error && entries.length === 0 && <section style={{marginTop:24,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
        <h2 style={{fontFamily:"Georgia,serif"}}>Scripture of the day</h2>
        <p>The church has not published a daily scripture yet. Please check again later.</p>
      </section>}
      {entries.map(entry => (
        <article key={entry.id} style={{marginTop:20,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
          <small>{new Date(entry.scripture_date).toLocaleDateString("en-GB")} · {entry.translation}</small>
          <h2 style={{fontFamily:"Georgia,serif",fontSize:27,marginBottom:8}}>{entry.title}</h2>
          <h3 style={{fontSize:15,color:"#456fba"}}>{entry.reference}</h3>
          <p style={{whiteSpace:"pre-wrap",lineHeight:1.8}}>{entry.scripture_text}</p>
          {entry.key_notes && <section><h3>Key notes</h3><p style={{whiteSpace:"pre-wrap",lineHeight:1.7}}>{entry.key_notes}</p></section>}
          {entry.inspiration && <section><h3>Daily inspiration</h3><p style={{whiteSpace:"pre-wrap",lineHeight:1.7}}>{entry.inspiration}</p></section>}
          {entry.reflection && <section><h3>Reflection</h3><p style={{whiteSpace:"pre-wrap",lineHeight:1.7}}>{entry.reflection}</p></section>}
          {entry.daily_application && <section><h3>Putting the Word into practice</h3><p style={{whiteSpace:"pre-wrap",lineHeight:1.7}}>{entry.daily_application}</p></section>}
        </article>
      ))}
      <section style={{marginTop:28,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
        <h2 style={{fontFamily:"Georgia,serif"}}>Send a prayer request</h2>
        <p style={{lineHeight:1.6,color:"#667794"}}>Share your prayer need with the pastoral team. Your request is confidential and is not visible to other members.</p>
        <form onSubmit={sendPrayer} style={{display:"grid",gap:12}}>
          <textarea required minLength={5} maxLength={5000} value={prayer} onChange={event=>setPrayer(event.target.value)} placeholder="Write your prayer request…" rows={5} style={{width:"100%",boxSizing:"border-box",padding:13,border:"1px solid #dbe5f3",borderRadius:8,font:"inherit",resize:"vertical"}} />
          <button disabled={sending} style={{justifySelf:"start",background:"#203f78",color:"#fff",border:0,borderRadius:6,padding:"12px 18px",fontWeight:700,cursor:"pointer"}}>{sending ? "Sending…" : "Send confidential prayer request"}</button>
        </form>
        {message && <p role="status" style={{fontSize:13,color:"#35613e",marginTop:12}}>{message}</p>}
      </section>
    </main>
  );
}
