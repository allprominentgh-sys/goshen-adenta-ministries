"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Radio, Save, Plus, RefreshCw, Trash2, Clock3, CalendarDays, Volume2 } from "lucide-react";

type Settings = { station_name: string; stream_url: string; tagline: string; is_on_air: boolean };
type Programme = { id: number; title: string; host: string | null; day_of_week: string; start_time: string; end_time: string; description: string | null; is_active: boolean };
type ProgrammeDraft = { title: string; host: string; day_of_week: string; start_time: string; end_time: string; description: string; is_active: boolean };

const emptySettings: Settings = { station_name: "Goshen Online Radio", stream_url: "", tagline: "The voice of Goshen", is_on_air: false };
const emptyProgramme: ProgrammeDraft = { title: "", host: "", day_of_week: "Sunday", start_time: "08:00", end_time: "09:00", description: "", is_active: true };
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function OnlineRadioPage() {
  const [settings, setSettings] = useState<Settings>(emptySettings);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [draft, setDraft] = useState<ProgrammeDraft>(emptyProgramme);
  const [editing, setEditing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/media/online-radio", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load radio settings.");
      setSettings({ ...emptySettings, ...(data.settings || {}) });
      setProgrammes(Array.isArray(data.programmes) ? data.programmes : []);
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to load radio settings."); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/online-radio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "settings", ...settings }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save station settings.");
      setMessage("Radio station settings saved."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save settings."); }
    finally { setBusy(false); }
  }

  async function saveProgramme(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/media/online-radio", { method: editing ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editing ? { type: "programme", id: editing, ...draft } : { type: "programme", ...draft }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save programme.");
      setMessage(editing ? "Programme updated." : "Programme added to schedule."); setDraft(emptyProgramme); setEditing(null); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to save programme."); }
    finally { setBusy(false); }
  }

  function editProgramme(item: Programme) {
    setEditing(item.id);
    setDraft({ title: item.title, host: item.host || "", day_of_week: item.day_of_week, start_time: item.start_time, end_time: item.end_time, description: item.description || "", is_active: item.is_active });
  }

  async function deleteProgramme(id: number) {
    if (!window.confirm("Delete this radio programme?")) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/media/online-radio", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Unable to delete programme.");
      setMessage("Programme deleted."); await load();
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to delete programme."); }
    finally { setBusy(false); }
  }

  return (
    <main className="radioPage">
      <header className="radioHeader"><Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link><span className="departmentTag"><Radio size={15} /> MEDIA DEPARTMENT</span></header>
      <section className="radioHero"><div><span className="eyebrow">BROADCASTING</span><h1>Online <em>Radio</em></h1><p>Manage the church radio station, streaming player and weekly programme schedule.</p></div><Radio className="heroIcon" size={68} strokeWidth={1.2} /></section>
      {message && <div className="notice success">{message}</div>}{error && <div className="notice error">{error}</div>}

      <div className="radioLayout">
        <section className="panel">
          <div className="panelHeading"><Volume2 size={19} /><div><h2>Station settings</h2><p>Configure the public radio player.</p></div></div>
          <form className="radioForm" onSubmit={saveSettings}>
            <label>Station name<input required value={settings.station_name} onChange={e => setSettings({ ...settings, station_name: e.target.value })} /></label>
            <label>Station tagline<input value={settings.tagline} onChange={e => setSettings({ ...settings, tagline: e.target.value })} placeholder="The voice of Goshen" /></label>
            <label>Streaming audio URL (HTTPS)<input type="url" value={settings.stream_url} onChange={e => setSettings({ ...settings, stream_url: e.target.value })} placeholder="https://your-radio-host.com/live.mp3" /></label>
            <label className="checkLine"><input type="checkbox" checked={settings.is_on_air} onChange={e => setSettings({ ...settings, is_on_air: e.target.checked })} /> Mark station as ON AIR</label>
            <button className="primaryButton" disabled={busy}><Save size={15} /> Save station settings</button>
          </form>
          <div className="playerPreview"><div className="playerTitle"><span className={settings.is_on_air ? "liveDot" : "offDot"} />{settings.is_on_air ? "ON AIR" : "OFF AIR"}</div><strong>{settings.station_name}</strong><p>{settings.tagline}</p>{settings.stream_url ? <audio controls preload="none" src={settings.stream_url} /> : <small>Add a stream URL to enable the player preview.</small>}</div>
          <p className="hint">The player uses the streaming URL supplied by your radio hosting provider. This workspace does not create a radio stream or provide encoder hosting.</p>
        </section>

        <section className="panel">
          <div className="panelHeading"><CalendarDays size={19} /><div><h2>Programme schedule</h2><p>Create and manage weekly radio programmes.</p></div></div>
          <form className="radioForm" onSubmit={saveProgramme}>
            <h3>{editing ? "Edit programme" : "Add programme"}</h3>
            <label>Programme title<input required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Morning Worship" /></label>
            <label>Presenter / host<input value={draft.host} onChange={e => setDraft({ ...draft, host: e.target.value })} placeholder="Presenter name" /></label>
            <div className="timeGrid"><label>Day<select value={draft.day_of_week} onChange={e => setDraft({ ...draft, day_of_week: e.target.value })}>{days.map(day => <option key={day}>{day}</option>)}</select></label><label>Start<input required type="time" value={draft.start_time} onChange={e => setDraft({ ...draft, start_time: e.target.value })} /></label><label>End<input required type="time" value={draft.end_time} onChange={e => setDraft({ ...draft, end_time: e.target.value })} /></label></div>
            <label>Description<textarea rows={3} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Programme details" /></label>
            <label className="checkLine"><input type="checkbox" checked={draft.is_active} onChange={e => setDraft({ ...draft, is_active: e.target.checked })} /> Active in schedule</label>
            <div className="formActions"><button className="primaryButton" disabled={busy}><Plus size={15} /> {editing ? "Update programme" : "Add to schedule"}</button>{editing && <button type="button" className="secondaryButton" onClick={() => { setEditing(null); setDraft(emptyProgramme); }}>Cancel</button>}</div>
          </form>
        </section>
      </div>

      <section className="panel schedulePanel"><div className="scheduleHeading"><div><h2>Weekly schedule</h2><p>{programmes.length} programme{programmes.length === 1 ? "" : "s"} configured</p></div><button className="refreshButton" onClick={load} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
        {loading ? <div className="emptyState">Loading schedule...</div> : programmes.length === 0 ? <div className="emptyState"><Clock3 size={28} /><strong>No programmes scheduled</strong><span>Add the first programme using the form above.</span></div> :
          <div className="scheduleList">{days.map(day => { const items = programmes.filter(p => p.day_of_week === day).sort((a,b) => a.start_time.localeCompare(b.start_time)); return items.length ? <div className="dayGroup" key={day}><h3>{day}</h3>{items.map(item => <article className="programmeRow" key={item.id}><div className="programmeTime">{item.start_time} – {item.end_time}</div><div className="programmeInfo"><strong>{item.title}</strong><span>{item.host || "Goshen Online Radio"} · {item.is_active ? "Active" : "Inactive"}</span>{item.description && <p>{item.description}</p>}</div><div className="programmeActions"><button onClick={() => editProgramme(item)} disabled={busy}>Edit</button><button className="deleteButton" onClick={() => deleteProgramme(item.id)} disabled={busy}><Trash2 size={14} /></button></div></article>)}</div> : null; })}
          </div>}
      </section>

      <style jsx>{`
        .radioPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.radioHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .radioHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.radioHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.radioHero h1 em{font-style:normal;color:#a8e3b8}.radioHero p{max-width:600px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .radioLayout{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px;margin-bottom:20px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2,.scheduleHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p,.scheduleHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .radioForm{display:grid;gap:13px;margin-top:20px}.radioForm h3{font-size:14px;margin:4px 0;color:#315b3d}.radioForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .radioForm input:not([type=checkbox]),.radioForm textarea,.radioForm select{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:10px 11px;font:inherit;font-size:13px;color:#183c27;background:white}
        .checkLine{display:flex!important;grid-template-columns:18px 1fr;align-items:center;gap:9px!important;font-weight:500!important}.primaryButton,.secondaryButton{display:flex;align-items:center;justify-content:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}.primaryButton{background:#176b3a;color:white}.secondaryButton{background:#edf4ee;color:#315b3d}.primaryButton:disabled{opacity:.6}
        .playerPreview{margin-top:20px;padding:16px;border-radius:12px;background:#f0f7f1;border:1px solid #dce9df}.playerTitle{font-size:10px;font-weight:800;letter-spacing:1px;color:#36724a;display:flex;align-items:center;gap:7px;margin-bottom:12px}.liveDot,.offDot{width:8px;height:8px;border-radius:50%;background:#26934b}.offDot{background:#a7b4aa}.playerPreview strong{font-size:15px}.playerPreview p,.playerPreview small{display:block;color:#718778;font-size:12px;margin:5px 0 12px}.playerPreview audio{width:100%;height:36px}
        .hint{font-size:11px;line-height:1.6;color:#829287;margin:14px 0 0}.timeGrid{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:9px}.formActions{display:flex;gap:9px}
        .schedulePanel{margin-top:2px}.scheduleHeading{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}.refreshButton{display:flex;align-items:center;gap:7px;background:#f0f7f1;border:1px solid #dce9df;color:#28623b;padding:8px 11px;border-radius:8px;font-size:12px;cursor:pointer}
        .emptyState{min-height:170px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;color:#7b9080;font-size:12px}.emptyState strong{color:#355d40;font-size:14px}
        .dayGroup{margin:16px 0}.dayGroup h3{font-size:13px;color:#39734c;margin:0 0 8px}.programmeRow{display:grid;grid-template-columns:125px minmax(0,1fr) auto;gap:12px;align-items:center;padding:13px 0;border-top:1px solid #edf2ee}
        .programmeTime{font-size:12px;font-weight:800;color:#28623b}.programmeInfo strong{display:block;font-size:13px}.programmeInfo span,.programmeInfo p{font-size:11px;color:#718778}.programmeInfo p{margin:5px 0 0}.programmeActions{display:flex;gap:6px}.programmeActions button{display:flex;align-items:center;justify-content:center;gap:4px;border:1px solid #dce9df;background:white;color:#28623b;padding:6px 9px;border-radius:7px;font-size:11px;cursor:pointer}.programmeActions .deleteButton{color:#a33b2b}
        @media(max-width:850px){.radioLayout{grid-template-columns:1fr}}@media(max-width:550px){.radioPage{padding:0 16px 35px}.radioHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.timeGrid{grid-template-columns:1fr 1fr}.timeGrid label:first-child{grid-column:1/-1}.programmeRow{grid-template-columns:1fr auto}.programmeTime{grid-column:1/-1}}
      `}</style>
    </main>
  );
}
