"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import "./pastor.css";

type Ministry = { id:string; name:string; leader_name:string|null };
type Scripture = { id:string; reference:string; translation:string; scripture_text:string; reflection:string|null; is_public:boolean; created_at:string };
type Message = { id:string; subject:string; body:string; ministry_name:string|null; created_at:string };
type Data = { ministries:Ministry[]; scriptures:Scripture[]; messages:Message[] };
export default function PastorPortal(){
 const [data,setData]=useState<Data>({ministries:[],scriptures:[],messages:[]});
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState("");
 const [tab,setTab]=useState<"scripture"|"message">("scripture");
 async function load(){setLoading(true);try{const r=await fetch("/api/pastor/shepherding",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load portal");setData(d);}catch(e){setNotice(e instanceof Error?e.message:"Unable to load portal");}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setNotice("");const form=e.currentTarget;const values=Object.fromEntries(new FormData(form).entries());try{const r=await fetch("/api/pastor/shepherding",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...values,type:tab})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not publish");setNotice(tab==="scripture"?"Scripture published successfully.":"Pastoral message sent successfully.");form.reset();await load();}catch(e){setNotice(e instanceof Error?e.message:"Unable to complete request");}finally{setBusy(false);}}
 async function signOut(){await fetch("/api/admin/logout",{method:"POST"});window.location.href="/pastor/login";}
 return <main className="pastorShell">
  <header className="pastorTop"><Link href="/">GOSHEN <span>ADENTA MINISTRIES</span></Link><button className="pastorLogout" onClick={signOut}>Sign out</button></header>
  <section className="pastorHero"><div className="pastorEyebrow">PASTORAL MINISTRY</div><h1>Shepherding the church, together.</h1><p>A dedicated space for spiritual direction, encouragement and communication with every ministry. This portal does not manage church administration.</p><div className="pastorReadOnly">PASTORAL COMMUNICATION · SPIRITUAL OVERSIGHT</div></section>
  <section className="pastorSection"><div className="pastorWelcome"><div><h2>Good day, Pastor</h2><p className="pastorMuted">Share the Word, guide ministry leaders and stay connected with the work of the church.</p></div><div className="pastorWelcomeMark">✦</div></div>
   <div className="pastorTabs"><button className={tab==="scripture"?"active":""} onClick={()=>setTab("scripture")}>Share Scripture</button><button className={tab==="message"?"active":""} onClick={()=>setTab("message")}>Message Departments</button></div>
   <form className="pastorForm" onSubmit={submit}>
    {tab==="scripture"?<>
     <h3>Scripture & spiritual direction</h3>
     <label>Bible reference<input name="reference" required maxLength={180} placeholder="e.g. Psalm 23:1"/></label>
     <label>Translation<input name="translation" defaultValue="KJV" maxLength={80}/></label>
     <label>Scripture text<textarea name="scripture_text" required rows={4} maxLength={12000} placeholder="Enter the scripture passage…"/></label>
     <label>Pastoral reflection / prayer points<textarea name="reflection" rows={4} maxLength={12000} placeholder="Add encouragement, explanation or prayer points…"/></label>
     <label className="pastorCheck"><input type="checkbox" name="is_public" value="true"/> Show this scripture on the public church website</label>
     <label className="pastorCheck"><input type="checkbox" name="send_to_projection" value="true"/> Send this scripture to the church projection screen</label>
    </>:<>
     <h3>Pastoral communication</h3>
     <label>Recipient<select name="ministry_id" defaultValue="all"><option value="all">All departments</option>{data.ministries.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
     <label>Subject<input name="subject" required maxLength={180} placeholder="A word of encouragement…"/></label>
     <label>Message<textarea name="body" required rows={6} maxLength={12000} placeholder="Write your message or guidance to the department…"/></label>
    </>}
    <button disabled={busy}>{busy?"Please wait…":tab==="scripture"?"Publish scripture":"Send pastoral message"}</button>
    {notice&&<p className="pastorMessage" role="status">{notice}</p>}
   </form>
  </section>
  <section className="pastorSection"><h2>Ministries & department leaders</h2>{loading?<p className="pastorMuted">Loading ministries…</p>:<div className="pastorMinistryGrid">{data.ministries.map(m=><article key={m.id}><span className="pastorMinistryIcon">✦</span><strong>{m.name}</strong><small>{m.leader_name||"Leader not yet assigned"}</small></article>)}{!data.ministries.length&&<p className="pastorMuted">No active ministries are currently listed.</p>}</div>}</section>
  <section className="pastorSection"><h2>Recent scriptures shared</h2><div className="pastorFeed">{data.scriptures.map(s=><article key={s.id}><div className="pastorFeedMeta">{s.reference} · {s.translation} · {new Date(s.created_at).toLocaleDateString("en-GB")}</div><p>{s.scripture_text}</p>{s.reflection&&<small>{s.reflection}</small>}<span>{s.is_public?"Public website":"Pastor portal only"}</span></article>)}{!loading&&!data.scriptures.length&&<p className="pastorMuted">No scriptures have been shared yet.</p>}</div></section>
  <section className="pastorSection"><h2>Recent pastoral messages</h2><div className="pastorFeed">{data.messages.map(m=><article key={m.id}><div className="pastorFeedMeta">{m.ministry_name||"All departments"} · {new Date(m.created_at).toLocaleDateString("en-GB")}</div><strong>{m.subject}</strong><p>{m.body}</p></article>)}{!loading&&!data.messages.length&&<p className="pastorMuted">No pastoral messages have been sent yet.</p>}</div></section>
 </main>;
}
