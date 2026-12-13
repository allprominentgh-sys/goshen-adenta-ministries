"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Clapperboard, Plus, Save, RefreshCw, ExternalLink, Film, Trash2 } from "lucide-react";

type Project = {
  id: number; title: string; category: string; description: string | null;
  production_date: string | null; status: string; video_url: string | null;
  thumbnail_url: string | null; publish_url: string | null;
};
type Draft = {
  title: string; category: string; description: string; production_date: string;
  status: string; video_url: string; thumbnail_url: string; publish_url: string;
};
const blank: Draft = { title: "", category: "Church Service", description: "", production_date: "", status: "Planning", video_url: "", thumbnail_url: "", publish_url: "" };
const statuses = ["Planning", "Recording", "Editing", "Review", "Completed", "Published"];
const categories = ["Church Service", "Sermon", "Testimony", "Event", "Documentary", "Music Video", "Announcement", "Other"];

export default function VideoProductionPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/media/video-production", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load video projects.");
      setProjects(Array.isArray(data.projects) ? data.projects : []);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load video projects."); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  function edit(item: Project) {
    setEditing(item.id);
    setDraft({
      title: item.title, category: item.category, description: item.description || "",
      production_date: item.production_date ? item.production_date.slice(0, 10) : "",
      status: item.status, video_url: item.video_url || "", thumbnail_url: item.thumbnail_url || "",
      publish_url: item.publish_url || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/video-production", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...draft, id: editing } : draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save video project.");
      setMessage(editing ? "Video project updated." : "Video project added.");
      setDraft(blank); setEditing(null); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save video project."); }
    finally { setBusy(false); }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this video production project?")) return;
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/video-production", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete project.");
      setMessage("Video project deleted."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete project."); }
    finally { setBusy(false); }
  }

  return (
    <main className="videoPage">
      <header className="videoHeader"><Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link><span className="departmentTag"><Clapperboard size={15} /> MEDIA DEPARTMENT</span></header>
      <section className="videoHero"><div><span className="eyebrow">MEDIA PRODUCTION WORKFLOW</span><h1>Video <em>Production</em></h1><p>Plan, track and organise church video productions from recording through editing, review and publication.</p></div><Clapperboard className="heroIcon" size={68} strokeWidth={1.2} /></section>
      {message && <div className="notice success">{message}</div>}{error && <div className="notice error">{error}</div>}

      <div className="videoLayout">
        <section className="panel editorPanel">
          <div className="panelHeading"><Plus size={19} /><div><h2>{editing ? "Edit production" : "New production"}</h2><p>Record the project details and production progress.</p></div></div>
          <form className="videoForm" onSubmit={save}>
            <label>Production title<input required maxLength={180} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Sunday service highlights" /></label>
            <div className="twoCol"><label>Production category<select value={draft.category} onChange={e => setDraft({ ...draft, category: e.target.value })}>{categories.map(v => <option key={v}>{v}</option>)}</select></label><label>Workflow status<select value={draft.status} onChange={e => setDraft({ ...draft, status: e.target.value })}>{statuses.map(v => <option key={v}>{v}</option>)}</select></label></div>
            <label>Description / production notes<textarea rows={4} maxLength={4000} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Production brief, camera notes, editor instructions..." /></label>
            <label>Production / recording date<input type="date" value={draft.production_date} onChange={e => setDraft({ ...draft, production_date: e.target.value })} /></label>
            <label>Video file URL (HTTPS)<input type="url" value={draft.video_url} onChange={e => setDraft({ ...draft, video_url: e.target.value })} placeholder="https://..." /></label>
            <label>Thumbnail image URL (HTTPS)<input type="url" value={draft.thumbnail_url} onChange={e => setDraft({ ...draft, thumbnail_url: e.target.value })} placeholder="https://..." /></label>
            <label>Published video link (HTTPS)<input type="url" value={draft.publish_url} onChange={e => setDraft({ ...draft, publish_url: e.target.value })} placeholder="YouTube or church website link" /></label>
            <div className="formActions"><button className="primaryButton" disabled={busy}><Save size={15} /> {busy ? "Saving..." : editing ? "Update project" : "Save project"}</button>{editing && <button type="button" className="secondaryButton" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel</button>}</div>
          </form>
          <p className="hint">This workspace tracks production records and links to hosted video files. It does not perform video editing or upload large video files itself.</p>
        </section>

        <section className="panel libraryPanel">
          <div className="libraryHeading"><div><h2>Production library</h2><p>{projects.length} project{projects.length === 1 ? "" : "s"} recorded</p></div><button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
          {loading ? <div className="emptyState">Loading projects...</div> : projects.length === 0 ? <div className="emptyState"><Film size={30} /><strong>No video projects yet</strong><span>Add your first production using the form.</span></div> :
            <div className="projectList">{projects.map(item => <article className="projectCard" key={item.id}>
              <div className="projectThumb">{item.thumbnail_url ? <img src={item.thumbnail_url} alt="" /> : <Film size={28} />}</div>
              <div className="projectInfo"><div className="projectTitle"><h3>{item.title}</h3><span className={"status status" + item.status.replace(/\s/g, "")}>{item.status}</span></div>
                <small>{item.category}{item.production_date ? " · " + new Date(item.production_date).toLocaleDateString() : ""}</small>
                {item.description && <p>{item.description}</p>}
                <div className="projectActions"><button onClick={() => edit(item)} disabled={busy}>Edit</button>{item.video_url && <a href={item.video_url} target="_blank" rel="noreferrer">Video file <ExternalLink size={13} /></a>}{item.publish_url && <a href={item.publish_url} target="_blank" rel="noreferrer">Published link <ExternalLink size={13} /></a>}<button className="deleteButton" onClick={() => remove(item.id)} disabled={busy}><Trash2 size={14} /> Delete</button></div>
              </div>
            </article>)}</div>}
        </section>
      </div>

      <style jsx>{`
        .videoPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.videoHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .videoHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.videoHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.videoHero h1 em{font-style:normal;color:#a8e3b8}.videoHero p{max-width:620px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .videoLayout{display:grid;grid-template-columns:minmax(280px,380px) minmax(0,1fr);gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.libraryHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.libraryHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .videoForm{display:grid;gap:13px;margin-top:20px}.videoForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .videoForm input,.videoForm textarea,.videoForm select{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:#183c27;background:white}
        .twoCol{display:grid;grid-template-columns:1fr 1fr;gap:10px}.formActions{display:flex;gap:9px;flex-wrap:wrap}
        .primaryButton,.secondaryButton{display:flex;align-items:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}.primaryButton{background:#176b3a;color:white}.secondaryButton{background:#edf4ee;color:#315b3d}.primaryButton:disabled{opacity:.6}
        .hint{font-size:11px;line-height:1.6;color:#829287;margin:14px 0 0}.libraryHeading{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px}
        .refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
        .emptyState{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}
        .projectList{display:grid;gap:13px}.projectCard{display:grid;grid-template-columns:125px minmax(0,1fr);gap:14px;padding:12px;border:1px solid #e0eae2;border-radius:12px}
        .projectThumb{width:125px;height:105px;border-radius:9px;background:#e7f4e9;color:#39734c;display:grid;place-items:center;overflow:hidden}.projectThumb img{width:100%;height:100%;object-fit:cover}
        .projectTitle{display:flex;justify-content:space-between;align-items:start;gap:8px}.projectTitle h3{font-size:14px;margin:0}.status{font-size:9px;font-weight:800;padding:5px 7px;border-radius:20px;background:#e7f0e8;color:#45634b;white-space:nowrap}
        .statusPublished,.statusCompleted{background:#e1f3e5;color:#23623a}.statusEditing,.statusRecording{background:#e7effa;color:#315c8b}.statusReview{background:#f8f0dc;color:#80632a}
        .projectInfo small{display:block;font-size:10px;color:#718778;margin:7px 0}.projectInfo p{font-size:11px;line-height:1.5;color:#647a69}
        .projectActions{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.projectActions button,.projectActions a{display:inline-flex;align-items:center;gap:5px;text-decoration:none;border:1px solid #dce9df;background:white;color:#28623b;padding:6px 9px;border-radius:7px;font-size:11px;cursor:pointer}.projectActions .deleteButton{color:#a33b2b}
        @media(max-width:900px){.videoLayout{grid-template-columns:1fr}}@media(max-width:550px){.videoPage{padding:0 16px 35px}.videoHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.twoCol{grid-template-columns:1fr}.projectCard{grid-template-columns:85px minmax(0,1fr)}.projectThumb{width:85px;height:85px}.projectTitle{flex-direction:column}}
      `}</style>
    </main>
  );
}
