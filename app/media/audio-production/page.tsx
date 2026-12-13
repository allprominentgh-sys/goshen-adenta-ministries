"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, AudioLines, Plus, Save, RefreshCw, ExternalLink, Music2, Trash2 } from "lucide-react";

type Track = { id:number; title:string; category:string; artist:string|null; description:string|null; recorded_at:string|null; status:string; audio_url:string|null; cover_url:string|null; published_url:string|null };
type Draft = { title:string; category:string; artist:string; description:string; recorded_at:string; status:string; audio_url:string; cover_url:string; published_url:string };
const blank:Draft = { title:"", category:"Worship", artist:"", description:"", recorded_at:"", status:"Planning", audio_url:"", cover_url:"", published_url:"" };
const categories = ["Worship","Sermon","Choir","Live Recording","Podcast Intro","Radio Jingle","Testimony","Announcement","Other"];
const statuses = ["Planning","Recording","Editing","Mixing","Mastering","Review","Completed","Published"];

export default function AudioProductionPage() {
  const [tracks,setTracks] = useState<Track[]>([]);
  const [draft,setDraft] = useState<Draft>(blank);
  const [editing,setEditing] = useState<number|null>(null);
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/media/audio-production",{cache:"no-store"});
      const data = await response.json();
      if(!response.ok) throw new Error(data.error || "Unable to load audio projects.");
      setTracks(Array.isArray(data.tracks)?data.tracks:[]);
    } catch(err) { setError(err instanceof Error?err.message:"Unable to load audio projects."); }
    finally { setLoading(false); }
  }
  useEffect(()=>{load();},[]);

  function edit(item:Track) {
    setEditing(item.id);
    setDraft({title:item.title,category:item.category,artist:item.artist||"",description:item.description||"",recorded_at:item.recorded_at?item.recorded_at.slice(0,10):"",status:item.status,audio_url:item.audio_url||"",cover_url:item.cover_url||"",published_url:item.published_url||""});
    window.scrollTo({top:0,behavior:"smooth"});
  }

  async function save(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/audio-production",{method:editing?"PATCH":"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(editing?{...draft,id:editing}:draft)});
      const data = await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to save audio project.");
      setMessage(editing?"Audio project updated.":"Audio project added.");
      setDraft(blank); setEditing(null); await load();
    } catch(err) { setError(err instanceof Error?err.message:"Unable to save audio project."); }
    finally { setBusy(false); }
  }

  async function remove(id:number) {
    if(!window.confirm("Delete this audio production record?")) return;
    setBusy(true); setMessage(""); setError("");
    try {
      const response=await fetch("/api/media/audio-production",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});
      const data=await response.json(); if(!response.ok) throw new Error(data.error||"Unable to delete record.");
      setMessage("Audio production record deleted."); await load();
    } catch(err) { setError(err instanceof Error?err.message:"Unable to delete record."); }
    finally { setBusy(false); }
  }

  return <main className="audioPage">
    <header className="audioHeader"><Link href="/media" className="backLink"><ArrowLeft size={17}/> Media dashboard</Link><span className="departmentTag"><AudioLines size={15}/> MEDIA DEPARTMENT</span></header>
    <section className="audioHero"><div><span className="eyebrow">MEDIA PRODUCTION WORKFLOW</span><h1>Audio <em>Production</em></h1><p>Organise church audio recordings from planning and recording through mixing, mastering and publication.</p></div><AudioLines className="heroIcon" size={68} strokeWidth={1.2}/></section>
    {message&&<div className="notice success">{message}</div>}{error&&<div className="notice error">{error}</div>}
    <div className="audioLayout">
      <section className="panel editorPanel">
        <div className="panelHeading"><Plus size={19}/><div><h2>{editing?"Edit audio project":"New audio project"}</h2><p>Record the track details and production progress.</p></div></div>
        <form className="audioForm" onSubmit={save}>
          <label>Track / production title<input required maxLength={180} value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Sunday worship session"/></label>
          <div className="twoCol"><label>Category<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(v=><option key={v}>{v}</option>)}</select></label><label>Workflow status<select value={draft.status} onChange={e=>setDraft({...draft,status:e.target.value})}>{statuses.map(v=><option key={v}>{v}</option>)}</select></label></div>
          <label>Artist / speaker / choir<input maxLength={160} value={draft.artist} onChange={e=>setDraft({...draft,artist:e.target.value})} placeholder="Artist or speaker name"/></label>
          <label>Description / production notes<textarea rows={4} maxLength={4000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})} placeholder="Recording notes, sound requirements, editor instructions..."/></label>
          <label>Recording date<input type="date" value={draft.recorded_at} onChange={e=>setDraft({...draft,recorded_at:e.target.value})}/></label>
          <label>Audio file URL (HTTPS)<input type="url" value={draft.audio_url} onChange={e=>setDraft({...draft,audio_url:e.target.value})} placeholder="https://.../recording.mp3"/></label>
          <label>Cover image URL (HTTPS)<input type="url" value={draft.cover_url} onChange={e=>setDraft({...draft,cover_url:e.target.value})} placeholder="https://..."/></label>
          <label>Published audio link (HTTPS)<input type="url" value={draft.published_url} onChange={e=>setDraft({...draft,published_url:e.target.value})} placeholder="Public audio or streaming page"/></label>
          <div className="formActions"><button className="primaryButton" disabled={busy}><Save size={15}/>{busy?"Saving...":editing?"Update project":"Save project"}</button>{editing&&<button type="button" className="secondaryButton" onClick={()=>{setEditing(null);setDraft(blank);}}>Cancel</button>}</div>
        </form>
        <p className="hint">This workspace tracks production records and links to hosted audio. It does not record, mix or master audio, or upload large audio files itself.</p>
      </section>
      <section className="panel libraryPanel">
        <div className="libraryHeading"><div><h2>Audio production library</h2><p>{tracks.length} project{tracks.length===1?"":"s"} recorded</p></div><button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
        {loading?<div className="emptyState">Loading audio projects...</div>:tracks.length===0?<div className="emptyState"><Music2 size={30}/><strong>No audio projects yet</strong><span>Add your first production using the form.</span></div>:
          <div className="trackList">{tracks.map(item=><article className="trackCard" key={item.id}>
            <div className="trackCover">{item.cover_url?<img src={item.cover_url} alt=""/>:<Music2 size={28}/>}</div>
            <div className="trackInfo"><div className="trackTitle"><h3>{item.title}</h3><span className={"status status"+item.status.replace(/\s/g,"")}>{item.status}</span></div>
              <small>{item.category}{item.artist?" · "+item.artist:""}{item.recorded_at?" · "+new Date(item.recorded_at).toLocaleDateString():""}</small>
              {item.description&&<p>{item.description}</p>}
              {item.audio_url&&<audio controls preload="none" src={item.audio_url}/>}
              <div className="trackActions"><button onClick={()=>edit(item)} disabled={busy}>Edit</button>{item.audio_url&&<a href={item.audio_url} target="_blank" rel="noreferrer">Audio file <ExternalLink size={13}/></a>}{item.published_url&&<a href={item.published_url} target="_blank" rel="noreferrer">Published link <ExternalLink size={13}/></a>}<button className="deleteButton" onClick={()=>remove(item.id)} disabled={busy}><Trash2 size={14}/> Delete</button></div>
            </div>
          </article>)}</div>}
      </section>
    </div>
    <style jsx>{`
      .audioPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.audioHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}.backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
      .audioHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}.eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.audioHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.audioHero h1 em{font-style:normal;color:#a8e3b8}.audioHero p{max-width:620px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
      .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}.audioLayout{display:grid;grid-template-columns:minmax(280px,380px) minmax(0,1fr);gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
      .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.libraryHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.libraryHeading p{font-size:12px;color:#718778;margin:5px 0 0}.audioForm{display:grid;gap:13px;margin-top:20px}.audioForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
      .audioForm input,.audioForm textarea,.audioForm select{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:#183c27;background:white}.twoCol{display:grid;grid-template-columns:1fr 1fr;gap:10px}.formActions{display:flex;gap:9px;flex-wrap:wrap}.primaryButton,.secondaryButton{display:flex;align-items:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}.primaryButton{background:#176b3a;color:white}.secondaryButton{background:#edf4ee;color:#315b3d}.primaryButton:disabled{opacity:.6}
      .hint{font-size:11px;line-height:1.6;color:#829287;margin:14px 0 0}.libraryHeading{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px}.refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
      .emptyState{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}.trackList{display:grid;gap:13px}.trackCard{display:grid;grid-template-columns:105px minmax(0,1fr);gap:14px;padding:12px;border:1px solid #e0eae2;border-radius:12px}.trackCover{width:105px;height:105px;border-radius:9px;background:#e7f4e9;color:#39734c;display:grid;place-items:center;overflow:hidden}.trackCover img{width:100%;height:100%;object-fit:cover}
      .trackTitle{display:flex;justify-content:space-between;align-items:start;gap:8px}.trackTitle h3{font-size:14px;margin:0}.status{font-size:9px;font-weight:800;padding:5px 7px;border-radius:20px;background:#e7f0e8;color:#45634b;white-space:nowrap}.statusPublished,.statusCompleted{background:#e1f3e5;color:#23623a}.statusEditing,.statusMixing,.statusMastering,.statusRecording{background:#e7effa;color:#315c8b}.statusReview{background:#f8f0dc;color:#80632a}
      .trackInfo small{display:block;font-size:10px;color:#718778;margin:7px 0}.trackInfo p{font-size:11px;line-height:1.5;color:#647a69}.trackInfo audio{width:100%;height:34px;margin:7px 0}.trackActions{display:flex;gap:7px;flex-wrap:wrap;margin-top:9px}.trackActions button,.trackActions a{display:inline-flex;align-items:center;gap:5px;text-decoration:none;border:1px solid #dce9df;background:white;color:#28623b;padding:6px 9px;border-radius:7px;font-size:11px;cursor:pointer}.trackActions .deleteButton{color:#a33b2b}
      @media(max-width:900px){.audioLayout{grid-template-columns:1fr}}@media(max-width:550px){.audioPage{padding:0 16px 35px}.audioHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.twoCol{grid-template-columns:1fr}.trackCard{grid-template-columns:75px minmax(0,1fr)}.trackCover{width:75px;height:75px}.trackTitle{flex-direction:column}}
    `}</style>
  </main>;
}
