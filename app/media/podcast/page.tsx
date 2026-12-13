"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Headphones, Plus, Save, Trash2, ExternalLink, RefreshCw, Radio } from "lucide-react";

type Episode = {
  id: string;
  title: string;
  speaker: string | null;
  description: string | null;
  audio_url: string | null;
  external_url: string | null;
  cover_image_url: string | null;
  episode_date: string | null;
  is_published: boolean;
};

type Draft = {
  title: string;
  speaker: string;
  description: string;
  audio_url: string;
  external_url: string;
  cover_image_url: string;
  episode_date: string;
  is_published: boolean;
};

const blank: Draft = {
  title: "", speaker: "", description: "", audio_url: "",
  external_url: "", cover_image_url: "", episode_date: "", is_published: true,
};

export default function MediaPodcastPage() {
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [draft, setDraft] = useState<Draft>(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/media/podcast", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load podcast episodes.");
      setEpisodes(Array.isArray(data.episodes) ? data.episodes : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load podcast episodes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function update<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function beginEdit(episode: Episode) {
    setEditing(episode.id);
    setDraft({
      title: episode.title || "",
      speaker: episode.speaker || "",
      description: episode.description || "",
      audio_url: episode.audio_url || "",
      external_url: episode.external_url || "",
      cover_image_url: episode.cover_image_url || "",
      episode_date: episode.episode_date ? episode.episode_date.slice(0, 10) : "",
      is_published: !!episode.is_published,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/media/podcast", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { ...draft, id: editing } : draft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save episode.");
      setMessage(editing ? "Podcast episode updated." : "Podcast episode added.");
      setDraft(blank);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save episode.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Delete this podcast episode? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/media/podcast", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to delete episode.");
      setMessage("Podcast episode deleted.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete episode.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="podcastPage">
      <header className="podcastHeader">
        <Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link>
        <span className="departmentTag"><Headphones size={15} /> MEDIA DEPARTMENT</span>
      </header>

      <section className="podcastHero">
        <div><span className="eyebrow">MEDIA PRODUCTION</span><h1>Podcast <em>Studio</em></h1>
          <p>Publish church messages, conversations and teachings for listeners everywhere.</p></div>
        <Headphones className="heroIcon" size={68} strokeWidth={1.2} />
      </section>

      {message && <div className="notice success">{message}</div>}
      {error && <div className="notice error">{error}</div>}

      <div className="podcastLayout">
        <section className="panel editorPanel">
          <div className="panelHeading"><Plus size={19} /><div><h2>{editing ? "Edit episode" : "Add an episode"}</h2><p>Complete the episode information below.</p></div></div>
          <form onSubmit={save} className="podcastForm">
            <label>Episode title<input required maxLength={180} value={draft.title} onChange={e => update("title", e.target.value)} placeholder="e.g. Walking in Faith" /></label>
            <label>Speaker / host<input value={draft.speaker} onChange={e => update("speaker", e.target.value)} placeholder="Pastor or guest speaker" /></label>
            <label>Description<textarea rows={4} value={draft.description} onChange={e => update("description", e.target.value)} placeholder="What will listeners learn from this episode?" /></label>
            <label>MP3 audio URL (HTTPS)<input type="url" value={draft.audio_url} onChange={e => update("audio_url", e.target.value)} placeholder="https://your-audio-host.com/episode.mp3" /></label>
            <label>Spotify / YouTube / external episode URL<input type="url" value={draft.external_url} onChange={e => update("external_url", e.target.value)} placeholder="https://..." /></label>
            <label>Cover image URL (optional)<input type="url" value={draft.cover_image_url} onChange={e => update("cover_image_url", e.target.value)} placeholder="https://..." /></label>
            <label>Episode date<input type="date" value={draft.episode_date} onChange={e => update("episode_date", e.target.value)} /></label>
            <label className="publishToggle"><input type="checkbox" checked={draft.is_published} onChange={e => update("is_published", e.target.checked)} /> Publish on the public podcast page</label>
            <div className="formActions"><button className="primaryButton" disabled={busy}><Save size={15} /> {busy ? "Saving..." : editing ? "Update episode" : "Save episode"}</button>
              {editing && <button type="button" className="secondaryButton" onClick={() => { setEditing(null); setDraft(blank); }}>Cancel edit</button>}</div>
          </form>
          <p className="hint">Provide at least one HTTPS MP3 audio URL or an external Spotify / YouTube episode link.</p>
        </section>

        <section className="panel episodesPanel">
          <div className="listHeading"><div><h2>Podcast episodes</h2><p>{episodes.length} episode{episodes.length === 1 ? "" : "s"} in the library</p></div>
            <button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
          {loading ? <div className="emptyState">Loading episodes...</div> : episodes.length === 0 ? (
            <div className="emptyState"><Radio size={30} /><strong>No episodes yet</strong><span>Your saved episodes will appear here.</span></div>
          ) : <div className="episodeList">{episodes.map(episode => (
            <article className="episodeCard" key={episode.id}>
              {episode.cover_image_url ? <img className="cover" src={episode.cover_image_url} alt="" /> : <div className="coverPlaceholder"><Headphones size={25} /></div>}
              <div className="episodeContent"><div className="episodeTitleRow"><h3>{episode.title}</h3><span className={episode.is_published ? "published" : "draftStatus"}>{episode.is_published ? "Published" : "Draft"}</span></div>
                <p className="meta">{episode.speaker || "Goshen Adenta Ministries"}{episode.episode_date ? " · " + new Date(episode.episode_date).toLocaleDateString() : ""}</p>
                <p className="description">{episode.description || "No description provided."}</p>
                {episode.audio_url && <audio controls preload="none" src={episode.audio_url} />}
                {episode.external_url && <a className="external" href={episode.external_url} target="_blank" rel="noreferrer">Open external episode <ExternalLink size={13} /></a>}
                <div className="episodeActions"><button onClick={() => beginEdit(episode)} disabled={busy}>Edit</button><button className="deleteButton" onClick={() => remove(episode.id)} disabled={busy}><Trash2 size={14} /> Delete</button></div>
              </div>
            </article>
          ))}</div>}
        </section>
      </div>

      <style jsx>{`
        .podcastPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}
        .podcastHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}
        .departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .podcastHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.podcastHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.podcastHero h1 em{font-style:normal;color:#a8e3b8}
        .podcastHero p{max-width:600px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .podcastLayout{display:grid;grid-template-columns:minmax(280px,370px) minmax(0,1fr);gap:20px;align-items:start}
        .panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}.panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}
        .panelHeading h2,.listHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.listHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .podcastForm{display:grid;gap:13px;margin-top:20px}.podcastForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .podcastForm input:not([type=checkbox]),.podcastForm textarea{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:#183c27;background:white}
        .publishToggle{display:flex!important;grid-template-columns:18px 1fr;align-items:center;gap:9px!important;font-weight:500!important}
        .formActions{display:flex;gap:9px;flex-wrap:wrap}.primaryButton,.secondaryButton{display:flex;align-items:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}
        .primaryButton{background:#176b3a;color:white}.secondaryButton{background:#edf4ee;color:#315b3d}.primaryButton:disabled{opacity:.6}
        .hint{font-size:11px;line-height:1.6;color:#829287;margin:14px 0 0}
        .listHeading{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:18px}
        .refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
        .emptyState{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}
        .episodeList{display:grid;gap:14px}.episodeCard{display:grid;grid-template-columns:110px minmax(0,1fr);gap:14px;border:1px solid #e0eae2;border-radius:12px;padding:12px}
        .cover,.coverPlaceholder{width:110px;height:110px;border-radius:9px;object-fit:cover;background:#e7f4e9}.coverPlaceholder{display:grid;place-items:center;color:#267343}
        .episodeTitleRow{display:flex;justify-content:space-between;align-items:start;gap:8px}.episodeTitleRow h3{font-size:15px;margin:0}
        .published,.draftStatus{white-space:nowrap;font-size:10px;font-weight:800;padding:5px 8px;border-radius:20px;background:#e1f3e5;color:#23623a}.draftStatus{background:#f2eee1;color:#78632b}
        .meta{font-size:11px;color:#718778;margin:7px 0}.description{font-size:12px;line-height:1.5;color:#5f7665}
        audio{width:100%;height:34px;margin:5px 0}.external{display:inline-flex;gap:5px;align-items:center;color:#267343;font-size:11px;text-decoration:none;margin:5px 0}
        .episodeActions{display:flex;gap:8px;margin-top:9px}.episodeActions button{display:flex;align-items:center;gap:5px;border:1px solid #dce9df;background:white;color:#28623b;padding:6px 10px;border-radius:7px;font-size:11px;cursor:pointer}
        .episodeActions .deleteButton{color:#a33b2b}.episodeActions button:disabled{opacity:.5}
        @media(max-width:900px){.podcastLayout{grid-template-columns:1fr}}
        @media(max-width:550px){.podcastPage{padding:0 16px 35px}.podcastHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.episodeCard{grid-template-columns:78px minmax(0,1fr)}.cover,.coverPlaceholder{width:78px;height:78px}}
      `}</style>
    </main>
  );
}
