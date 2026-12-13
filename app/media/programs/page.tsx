"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ImagePlus, Save, RefreshCw, ExternalLink, Eye, EyeOff, Trash2 } from "lucide-react";

type Banner = {
  id: number;
  title: string;
  subtitle: string | null;
  image_url: string;
  button_label: string | null;
  button_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_published: boolean;
};

type Draft = {
  title: string; subtitle: string; image_url: string; button_label: string;
  button_url: string; starts_at: string; ends_at: string; is_published: boolean;
};

const blank: Draft = { title: "", subtitle: "", image_url: "", button_label: "", button_url: "", starts_at: "", ends_at: "", is_published: true };

export default function MediaProgramsPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/media/program-banners", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to load programme banners.");
      setBanners(Array.isArray(result.banners) ? result.banners : []);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load programme banners."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function edit(item: Banner) {
    setEditing(item.id);
    setDraft({
      title: item.title || "", subtitle: item.subtitle || "", image_url: item.image_url || "",
      button_label: item.button_label || "", button_url: item.button_url || "",
      starts_at: item.starts_at ? item.starts_at.slice(0, 16) : "",
      ends_at: item.ends_at ? item.ends_at.slice(0, 16) : "", is_published: !!item.is_published,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/program-banners", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...draft, id: editing } : draft),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to save banner.");
      setMessage(editing ? "Programme banner updated." : "Programme banner created.");
      setDraft(blank); setEditing(null); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save banner."); }
    finally { setBusy(false); }
  }

  async function remove(id: number) {
    if (!window.confirm("Delete this programme banner?")) return;
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/program-banners", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to delete banner.");
      setMessage("Programme banner deleted."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete banner."); }
    finally { setBusy(false); }
  }

  async function toggle(item: Banner) {
    setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/program-banners", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, is_published: !item.is_published }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to update publishing status.");
      setMessage(item.is_published ? "Banner moved to draft." : "Banner published."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to update banner."); }
    finally { setBusy(false); }
  }

  return (
    <main className="programPage">
      <header className="programHeader"><Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link><span className="departmentTag"><CalendarDays size={15} /> MEDIA DEPARTMENT</span></header>
      <section className="programHero"><div><span className="eyebrow">CHURCH COMMUNICATIONS</span><h1>Programme <em>Banners</em></h1><p>Create, schedule and publish visual announcements for church services, conferences and special programmes.</p></div><CalendarDays className="heroIcon" size={68} strokeWidth={1.2} /></section>
      {message && <div className="notice success">{message}</div>}{error && <div className="notice error">{error}</div>}

      <div className="programLayout">
        <section className="panel editorPanel">
          <div className="panelHeading"><ImagePlus size={19} /><div><h2>{editing ? "Edit programme banner" : "Create programme banner"}</h2><p>Enter the banner details and publishing period.</p></div></div>
          <form className="programForm" onSubmit={save}>
            <label>Programme title<input required minLength={3} maxLength={180} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Sunday Worship Service" /></label>
            <label>Subtitle / announcement<textarea rows={3} maxLength={500} value={draft.subtitle} onChange={e => setDraft({ ...draft, subtitle: e.target.value })} placeholder="Join us for a time of worship..." /></label>
            <label>Banner image URL (HTTPS)<input required type="url" value={draft.image_url} onChange={e => setDraft({ ...draft, image_url: e.target.value })} placeholder="https://..." /></label>
            <div className="twoCol"><label>Button label<input maxLength={60} value={draft.button_label} onChange={e => setDraft({ ...draft, button_label: e.target.value })} placeholder="Learn more" /></label><label>Button link (HTTPS)<input type="url" value={draft.button_url} onChange={e => setDraft({ ...draft, button_url: e.target.value })} placeholder="https://..." /></label></div>
            <div className="twoCol"><label>Publish from<input type="datetime-local" value={draft.starts_at} onChange={e => setDraft({ ...draft, starts_at: e.target.value })} /></label><label>Publish until<input type="datetime-local" value={draft.ends_at} onChange={e => setDraft({ ...draft, ends_at: e.target.value })} /></label></div>
            <label className="checkLine"><input type="checkbox" checked={draft.is_published} onChange={e => setDraft({ ...draft, is_published: e.target.checked })} /> Publish banner on the website</label>
            <div className="formActions"><button className="primaryButton" disabled={busy}><Save size={15} /> {busy ? "Saving..." : editing ? "Update banner" : "Save banner"}</button>{editing && <button type="button" className="secondaryButton" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel edit</button>}</div>
          </form>
          <p className="hint">This version uses an HTTPS image URL. Direct image uploads can be enabled after the church's storage destination is confirmed.</p>
        </section>

        <section className="panel libraryPanel">
          <div className="libraryHeading"><div><h2>Banner library</h2><p>{banners.length} banner{banners.length === 1 ? "" : "s"} recorded</p></div><button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
          {loading ? <div className="emptyState">Loading banners...</div> : banners.length === 0 ? <div className="emptyState"><CalendarDays size={30} /><strong>No programme banners yet</strong><span>Create the first banner using the form.</span></div> :
            <div className="bannerList">{banners.map(item => <article className="bannerCard" key={item.id}>
              <div className="bannerImage">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={item.image_url} alt={item.title} /><span className={item.is_published ? "published" : "draftStatus"}>{item.is_published ? "Published" : "Draft"}</span></div>
              <div className="bannerInfo"><h3>{item.title}</h3>{item.subtitle && <p>{item.subtitle}</p>}
                <small>{item.starts_at ? "From " + new Date(item.starts_at).toLocaleString() : "No start date"}{item.ends_at ? " · Until " + new Date(item.ends_at).toLocaleString() : ""}</small>
                <div className="bannerActions"><button onClick={() => edit(item)} disabled={busy}>Edit</button><button onClick={() => toggle(item)} disabled={busy}>{item.is_published ? <><EyeOff size={14} /> Unpublish</> : <><Eye size={14} /> Publish</>}</button>{item.button_url && <a href={item.button_url} target="_blank" rel="noreferrer">Link <ExternalLink size={13} /></a>}<button className="deleteButton" onClick={() => remove(item.id)} disabled={busy}><Trash2 size={14} /> Delete</button></div>
              </div>
            </article>)}</div>}
        </section>
      </div>

      <style jsx>{`
        .programPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.programHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .programHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.programHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.programHero h1 em{font-style:normal;color:#a8e3b8}.programHero p{max-width:620px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .programLayout{display:grid;grid-template-columns:minmax(280px,390px) minmax(0,1fr);gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.libraryHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.libraryHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .programForm{display:grid;gap:13px;margin-top:20px}.programForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .programForm input:not([type=checkbox]),.programForm textarea{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:#183c27;background:white}
        .twoCol{display:grid;grid-template-columns:1fr 1fr;gap:10px}.checkLine{display:flex!important;align-items:center;gap:9px!important;font-weight:500!important}
        .formActions{display:flex;gap:9px;flex-wrap:wrap}.primaryButton,.secondaryButton{display:flex;align-items:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}.primaryButton{background:#176b3a;color:white}.secondaryButton{background:#edf4ee;color:#315b3d}.primaryButton:disabled{opacity:.6}
        .hint{font-size:11px;line-height:1.6;color:#829287;margin:14px 0 0}.libraryHeading{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:18px}
        .refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
        .emptyState{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}
        .bannerList{display:grid;gap:14px}.bannerCard{border:1px solid #e0eae2;border-radius:12px;overflow:hidden}.bannerImage{height:170px;position:relative;background:#edf4ee}.bannerImage img{width:100%;height:100%;object-fit:cover}.published,.draftStatus{position:absolute;top:9px;left:9px;padding:5px 8px;border-radius:20px;font-size:10px;font-weight:800;background:#e1f3e5;color:#23623a}.draftStatus{background:#f2eee1;color:#78632b}
        .bannerInfo{padding:14px}.bannerInfo h3{font-size:15px;margin:0}.bannerInfo p{font-size:12px;color:#647a69;line-height:1.5}.bannerInfo small{font-size:10px;color:#829287}
        .bannerActions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.bannerActions button,.bannerActions a{display:inline-flex;align-items:center;gap:5px;text-decoration:none;border:1px solid #dce9df;background:white;color:#28623b;padding:6px 9px;border-radius:7px;font-size:11px;cursor:pointer}.bannerActions .deleteButton{color:#a33b2b}.bannerActions button:disabled{opacity:.5}
        @media(max-width:900px){.programLayout{grid-template-columns:1fr}}@media(max-width:550px){.programPage{padding:0 16px 35px}.programHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.twoCol{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
