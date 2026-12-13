"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Radio, Save, RefreshCw, Youtube, ExternalLink, Signal } from "lucide-react";

type StreamSettings = {
  youtube_channel_url: string;
  youtube_channel_id: string;
  live_video_id: string;
  is_live: boolean;
  updated_at?: string;
};

const empty: StreamSettings = {
  youtube_channel_url: "",
  youtube_channel_id: "",
  live_video_id: "",
  is_live: false,
};

function youtubeEmbedId(value: string) {
  const id = value.trim();
  if (/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return id;
  try {
    const url = new URL(id);
    if (url.hostname.endsWith("youtu.be")) return url.pathname.split("/").filter(Boolean)[0] || "";
    if (url.hostname.includes("youtube.com")) {
      return url.searchParams.get("v") || url.pathname.match(/\/(?:live|embed)\/([^/?]+)/)?.[1] || "";
    }
  } catch {}
  return "";
}

export default function MediaLivestreamPage() {
  const [settings, setSettings] = useState<StreamSettings>(empty);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const videoId = useMemo(() => youtubeEmbedId(settings.live_video_id), [settings.live_video_id]);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/media/livestream", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load livestream settings.");
      setSettings({ ...empty, ...(data.settings || {}) });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load livestream settings.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/media/livestream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save livestream settings.");
      setNotice("Livestream settings saved successfully.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save livestream settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="livePage">
      <header className="liveHeader">
        <Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link>
        <span className="departmentTag"><Radio size={15} /> MEDIA DEPARTMENT</span>
      </header>

      <section className="liveHero">
        <div><span className="eyebrow">LIVE BROADCAST CONTROL</span><h1>Livestream <em>Studio</em></h1>
          <p>Configure the church YouTube channel, connect the current live video and control its public live status.</p></div>
        <Signal className="heroIcon" size={68} strokeWidth={1.2} />
      </section>

      {notice && <div className="notice success">{notice}</div>}
      {error && <div className="notice error">{error}</div>}

      <div className="liveLayout">
        <section className="panel">
          <div className="panelHeading"><Youtube size={20} /><div><h2>Broadcast settings</h2><p>Update the YouTube livestream details.</p></div></div>
          <form className="liveForm" onSubmit={save}>
            <label>YouTube channel URL
              <input type="url" required value={settings.youtube_channel_url} onChange={e => setSettings({ ...settings, youtube_channel_url: e.target.value })} placeholder="https://www.youtube.com/@YourChurch" />
            </label>
            <label>YouTube channel ID
              <input value={settings.youtube_channel_id} onChange={e => setSettings({ ...settings, youtube_channel_id: e.target.value })} placeholder="UC..." />
            </label>
            <label>Live video ID or YouTube video URL
              <input value={settings.live_video_id} onChange={e => setSettings({ ...settings, live_video_id: e.target.value })} placeholder="Video ID or https://youtube.com/watch?v=..." />
            </label>
            <label className="checkLine"><input type="checkbox" checked={settings.is_live} onChange={e => setSettings({ ...settings, is_live: e.target.checked })} /> Mark the church broadcast as LIVE</label>
            <button className="primaryButton" disabled={busy || loading}><Save size={15} /> {busy ? "Saving..." : "Save broadcast settings"}</button>
          </form>
          <p className="hint">Only enter public YouTube channel and video details here. Never enter a YouTube stream key or password in this form.</p>
        </section>

        <section className="panel statusPanel">
          <div className="statusHeading"><div><h2>Broadcast status</h2><p>Public player preview</p></div><span className={settings.is_live ? "liveBadge" : "offlineBadge"}><i />{settings.is_live ? "LIVE" : "OFF AIR"}</span></div>
          {videoId ? <div className="videoFrame"><iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`} title="Goshen Adenta Ministries livestream preview" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div> : <div className="previewEmpty"><Youtube size={36} /><strong>No video selected</strong><span>Enter a YouTube live video ID or URL to preview it here.</span></div>}
          <div className="channelActions">
            {settings.youtube_channel_url && <a href={settings.youtube_channel_url} target="_blank" rel="noreferrer">Open church YouTube channel <ExternalLink size={13} /></a>}
            {videoId && <a href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`} target="_blank" rel="noreferrer">Open video on YouTube <ExternalLink size={13} /></a>}
          </div>
          {settings.updated_at && <p className="updated">Last updated: {new Date(settings.updated_at).toLocaleString()}</p>}
        </section>
      </div>

      <div className="footerActions"><button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14} /> {loading ? "Refreshing..." : "Refresh settings"}</button></div>

      <style jsx>{`
        .livePage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.liveHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .liveHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.liveHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.liveHero h1 em{font-style:normal;color:#a8e3b8}.liveHero p{max-width:600px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .liveLayout{display:grid;grid-template-columns:minmax(280px,390px) minmax(0,1fr);gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.statusHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.statusHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .liveForm{display:grid;gap:15px;margin-top:22px}.liveForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .liveForm input:not([type=checkbox]){width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:11px 12px;font:inherit;font-size:13px;color:#183c27;background:white}
        .liveForm input:focus{outline:none;border-color:#41915c;box-shadow:0 0 0 3px #41915c18}.checkLine{display:flex!important;grid-template-columns:18px 1fr;align-items:center;gap:9px!important;font-weight:500!important}
        .primaryButton{display:flex;justify-content:center;align-items:center;gap:7px;border:0;border-radius:9px;background:#176b3a;color:white;padding:12px;font-weight:700;cursor:pointer}.primaryButton:disabled{opacity:.6}
        .hint{font-size:11px;line-height:1.6;color:#829287;margin:15px 0 0}
        .statusHeading{display:flex;justify-content:space-between;align-items:start;gap:12px;margin-bottom:17px}.liveBadge,.offlineBadge{display:flex;align-items:center;gap:7px;border-radius:20px;padding:7px 10px;font-size:10px;font-weight:900;letter-spacing:.8px;background:#e1f3e5;color:#23623a}.offlineBadge{background:#edf1ed;color:#65756a}.liveBadge i,.offlineBadge i{width:7px;height:7px;border-radius:50%;background:#23964b}.offlineBadge i{background:#9aa69c}
        .videoFrame{position:relative;width:100%;aspect-ratio:16/9;background:#102b1a;border-radius:11px;overflow:hidden}.videoFrame iframe{width:100%;height:100%;border:0}
        .previewEmpty{aspect-ratio:16/9;background:#f0f7f1;border:1px dashed #cbdccd;border-radius:11px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#6e8a74;text-align:center;padding:15px}.previewEmpty strong{font-size:14px;color:#355d40}.previewEmpty span{font-size:11px;max-width:260px;line-height:1.5}
        .channelActions{display:flex;flex-wrap:wrap;gap:14px;margin-top:15px}.channelActions a{display:inline-flex;align-items:center;gap:5px;color:#267343;font-size:11px;text-decoration:none}.updated{font-size:10px;color:#87978b;margin-top:14px}
        .footerActions{display:flex;justify-content:flex-end;margin-top:16px}.refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:9px 12px;border-radius:8px;font-size:12px;cursor:pointer}
        @media(max-width:850px){.liveLayout{grid-template-columns:1fr}}@media(max-width:550px){.livePage{padding:0 16px 35px}.liveHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}}
      `}</style>
    </main>
  );
}
