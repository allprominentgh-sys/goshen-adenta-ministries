"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Plus, Save, Trash2, RefreshCw } from "lucide-react";
import "../pastor.css";

type Entry = {
  id:number; scripture_date:string; title:string; reference:string; translation:string;
  scripture_text:string; key_notes:string|null; inspiration:string|null; reflection:string|null;
  daily_application:string|null; status:"draft"|"ready_for_media";
};
type Draft = Omit<Entry,"id"|"status"> & { status:"draft"|"ready_for_media" };
const blank:Draft = { scripture_date:new Date().toISOString().slice(0,10),title:"",reference:"",translation:"KJV",scripture_text:"",key_notes:"",inspiration:"",reflection:"",daily_application:"",status:"draft" };

export default function DailyScripturePage(){
 const [entries,setEntries]=useState<Entry[]>([]);
 const [draft,setDraft]=useState<Draft>(blank);
 const [editing,setEditing]=useState<number|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [error,setError]=useState("");
 async function load(){setLoading(true);setError("");try{const r=await fetch("/api/pastor/daily-scripture",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load entries.");setEntries(Array.isArray(d.entries)?d.entries:[]);}catch(e){setError(e instanceof Error?e.message:"Unable to load entries.");}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 function edit(item:Entry){setEditing(item.id);setDraft({...item,scripture_date:item.scripture_date?.slice(0,10)||"",key_notes:item.key_notes||"",inspiration:item.inspiration||"",reflection:item.reflection||"",daily_application:item.daily_application||""});window.scrollTo({top:0,behavior:"smooth"});}
 async function save(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setMessage("");try{const r=await fetch("/api/pastor/daily-scripture",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(editing?{...draft,id:editing}:draft)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to save entry.");setMessage(editing?"Daily scripture updated.":"Daily scripture saved.");setDraft(blank);setEditing(null);await load();}catch(e){setError(e instanceof Error?e.message:"Unable to save entry.");}finally{setBusy(false);}}
 async function remove(id:number){if(!window.confirm("Delete this daily scripture entry?"))return;setBusy(true);try{const r=await fetch("/api/pastor/daily-scripture",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to delete entry.");setMessage("Entry deleted.");await load();}catch(e){setError(e instanceof Error?e.message:"Unable to delete entry.");}finally{setBusy(false);}}
 return <main className="pastorShell">
  <header className="pastorTop"><Link href="/pastor">← PASTOR PORTAL</Link><Link href="/api/admin/logout" className="pastorLogout">Return to portal</Link></header>
  <section className="pastorHero"><div className="pastorEyebrow">PASTORAL WORKSPACE</div><h1>Daily Scripture</h1><p>Prepare a daily Bible passage with key notes, inspiration, reflection and practical application.</p><div className="pastorReadOnly">PASTOR-LED SPIRITUAL CONTENT · PUBLISHED SCRIPTURE APPEARS ON THE HOMEPAGE</div></section>
  {message&&<p className="pastorMessage" role="status">{message}</p>}{error&&<p role="alert" className="pastorMessage">{error}</p>}
  <section className="pastorSection"><h2>{editing?"Edit daily entry":"Prepare a daily entry"}</h2>
   <form className="pastorForm" onSubmit={save}>
    <div className="pastorFormRow"><label>Date<input type="date" required value={draft.scripture_date} onChange={e=>setDraft({...draft,scripture_date:e.target.value})}/></label><label>Title<input required maxLength={180} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="A theme for today"/></label><label>Translation<input required maxLength={80} value={draft.translation} onChange={e=>setDraft({...draft,translation:e.target.value})}/></label></div>
    <label>Bible reference<input required maxLength={180} value={draft.reference} onChange={e=>setDraft({...draft,reference:e.target.value})} placeholder="e.g. Psalm 23:1–6"/></label>
    <label>Scripture passage<textarea required rows={5} maxLength={20000} value={draft.scripture_text} onChange={e=>setDraft({...draft,scripture_text:e.target.value})} placeholder="Enter the selected Bible passage…"/></label>
    <label>Key notes / interpretation<textarea rows={4} maxLength={12000} value={draft.key_notes||""} onChange={e=>setDraft({...draft,key_notes:e.target.value})} placeholder="Important points and context…"/></label>
    <label>Daily inspiration<textarea rows={3} maxLength={12000} value={draft.inspiration||""} onChange={e=>setDraft({...draft,inspiration:e.target.value})} placeholder="The encouragement or spiritual message…"/></label>
    <label>Reflection<textarea rows={3} maxLength={12000} value={draft.reflection||""} onChange={e=>setDraft({...draft,reflection:e.target.value})} placeholder="Questions for personal reflection…"/></label>
    <label>Practical application<textarea rows={3} maxLength={12000} value={draft.daily_application||""} onChange={e=>setDraft({...draft,daily_application:e.target.value})} placeholder="How to put today's message into practice…"/></label>
    <label>Status<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value as Draft["status"]})}><option value="draft">Save as draft</option><option value="ready_for_media">Publish on homepage</option></select></label>
    <div style={{display:"flex",gap:10,flexWrap:"wrap"}}><button disabled={busy}><Save size={15}/> {busy?"Saving…":editing?"Update entry":"Save daily scripture"}</button>{editing&&<button type="button" onClick={()=>{setEditing(null);setDraft(blank);}}>Cancel</button>}</div>
   </form>
  </section>
  <section className="pastorSection"><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12}}><h2>Scripture archive</h2><button type="button" onClick={load} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
   {loading?<p className="pastorMuted">Loading entries…</p>:entries.length===0?<p className="pastorMuted">No daily scripture entries yet.</p>:<div className="pastorReports">{entries.map(item=><article key={item.id}><div><strong>{item.title}</strong><small>{item.reference} · {new Date(item.scripture_date).toLocaleDateString("en-GB")} · {item.translation} · {item.status==="ready_for_media"?"Published on homepage":"Draft"}</small><p>{item.scripture_text.slice(0,180)}{item.scripture_text.length>180?"…":""}</p><button type="button" onClick={()=>edit(item)} disabled={busy}>Edit</button> <button type="button" onClick={()=>remove(item.id)} disabled={busy}><Trash2 size={13}/> Delete</button></div></article>)}</div>}
  </section>
 </main>;
}
