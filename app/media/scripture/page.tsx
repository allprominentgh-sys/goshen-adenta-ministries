"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Search, Send, Eye, EyeOff, MonitorPlay, ExternalLink, Trash2 } from "lucide-react";

type Projection = {
  reference: string;
  translation: string;
  scripture_text: string;
  is_visible: boolean;
};

const empty: Projection = { reference: "", translation: "KJV", scripture_text: "", is_visible: false };

export default function ScriptureProjectionStudio() {
  const [data, setData] = useState<Projection>(empty);
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await fetch("/api/admin/scripture", { cache: "no-store" });
      const result = await response.json();
      if (response.ok && result.projection) setData(result.projection);
    } catch {
      setError("Could not load the current projection.");
    }
  }

  useEffect(() => { load(); }, []);

  function change<K extends keyof Projection>(key: K, value: Projection[K]) {
    setData(current => ({ ...current, [key]: value }));
  }

  async function lookup() {
    if (!data.reference.trim()) {
      setMessage("Enter a Bible reference first, such as John 3:16.");
      return;
    }
    setLooking(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/bible?reference=" + encodeURIComponent(data.reference.trim()));
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Passage not found. Check the reference.");
      setData(current => ({
        ...current,
        reference: result.reference || current.reference,
        translation: "KJV",
        scripture_text: result.text || "",
      }));
      setMessage("Passage found. Review the text, then send it to the projector.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to look up this passage.");
    } finally {
      setLooking(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/media/scripture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, is_visible: true }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not send scripture.");
      setData(result.projection || { ...data, is_visible: true });
      setMessage("Scripture is now showing on the projection screen.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send scripture.");
    } finally {
      setBusy(false);
    }
  }

  async function clearScreen() {
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/media/scripture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, is_visible: false }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not clear screen.");
      setData(result.projection || { ...data, is_visible: false });
      setMessage("Projection screen cleared.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear screen.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="scripturePage">
      <header className="scriptureHeader">
        <Link href="/media" className="backLink"><ArrowLeft size={17} /> Media dashboard</Link>
        <span className="departmentTag"><MonitorPlay size={15} /> MEDIA DEPARTMENT</span>
      </header>

      <section className="scriptureHero">
        <div><span className="eyebrow">WORSHIP & SERVICE TOOLS</span><h1>Scripture <em>Projection</em></h1>
          <p>Prepare Bible passages and send them to the church display in real time.</p></div>
        <BookOpen className="heroIcon" size={68} strokeWidth={1.2} />
      </section>

      {message && <div className="notice success">{message}</div>}
      {error && <div className="notice error">{error}</div>}

      <div className="scriptureLayout">
        <section className="panel">
          <div className="panelHeading"><BookOpen size={19} /><div><h2>Prepare a passage</h2><p>Look up a Bible passage or enter text manually.</p></div></div>
          <form className="scriptureForm" onSubmit={submit}>
            <label>Bible reference
              <div className="lookupRow">
                <input required maxLength={180} value={data.reference} onChange={e => change("reference", e.target.value)} placeholder="e.g. John 3:16–17" />
                <button type="button" className="lookupButton" disabled={looking || busy} onClick={lookup}><Search size={15} /> {looking ? "Searching..." : "Find passage"}</button>
              </div>
            </label>
            <label>Bible translation
              <select value={data.translation} onChange={e => change("translation", e.target.value)}>
                <option>KJV</option><option>NKJV</option><option>WEB</option><option>ASV</option><option>Other / Entered text</option>
              </select>
            </label>
            <label>Scripture text
              <textarea required rows={8} maxLength={12000} value={data.scripture_text} onChange={e => change("scripture_text", e.target.value)} placeholder="Type or paste the verse text to display..." />
            </label>
            <div className="formActions">
              <button className="primaryButton" disabled={busy || looking}><Send size={15} /> {busy ? "Sending..." : "Send to projector"}</button>
              <button type="button" className="clearButton" disabled={busy} onClick={clearScreen}><EyeOff size={15} /> Clear screen</button>
            </div>
          </form>
          <p className="hint">Open the projection screen on the computer connected to the church projector. Keep this control page open on the Media team's device.</p>
        </section>

        <aside className="panel previewPanel">
          <div className="previewTop"><span><Eye size={15} /> LIVE PREVIEW</span><span className={data.is_visible ? "on" : "off"}>{data.is_visible ? "ON SCREEN" : "HIDDEN"}</span></div>
          <div className="previewBody">
            <BookOpen size={28} />
            <h2>{data.reference || "Your scripture reference"}</h2>
            <p>{data.scripture_text || "Your Bible passage will appear here as you prepare it."}</p>
            <small>{data.translation}</small>
          </div>
          <Link href="/scripture" target="_blank" className="openProjection">Open projection screen <ExternalLink size={14} /></Link>
          <div className="projectionHelp"><MonitorPlay size={19} /><div><b>How to use projection</b><p>Open the projection screen on the computer connected to the church projector. When you send a passage, the display updates automatically.</p></div></div>
        </aside>
      </div>

      <style jsx>{`
        .scripturePage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5% 45px}.scriptureHeader{height:76px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #dce9df}
        .backLink{display:flex;gap:8px;align-items:center;text-decoration:none;color:#27643b;font-size:13px;font-weight:700}.departmentTag{display:flex;gap:7px;align-items:center;color:#39734c;font-size:10px;font-weight:800;letter-spacing:1px}
        .scriptureHero{margin:30px 0;padding:32px 4%;border-radius:18px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;align-items:center;justify-content:space-between}
        .eyebrow{font-size:10px;letter-spacing:1.8px;color:#b8e4c5;font-weight:800}.scriptureHero h1{font-size:clamp(30px,4vw,43px);margin:10px 0}.scriptureHero h1 em{font-style:normal;color:#a8e3b8}.scriptureHero p{max-width:600px;color:#e0f0e4;font-size:13px;line-height:1.7}.heroIcon{color:#c5efd0;margin:0 3%}
        .notice{padding:12px 15px;border-radius:10px;margin:15px 0;font-size:13px}.success{background:#e4f4e8;color:#23623a}.error{background:#fff0ed;color:#a33b2b}
        .scriptureLayout{display:grid;grid-template-columns:minmax(300px,1fr) minmax(280px,.85fr);gap:20px;align-items:start}.panel{background:white;border:1px solid #dce9df;border-radius:15px;padding:22px}
        .panelHeading{display:flex;align-items:flex-start;gap:12px;color:#267343}.panelHeading h2{font-size:18px;margin:0;color:#183c27}.panelHeading p{font-size:12px;color:#718778;margin:5px 0 0}
        .scriptureForm{display:grid;gap:15px;margin-top:22px}.scriptureForm label{display:grid;gap:7px;font-size:12px;font-weight:700;color:#385b42}
        .scriptureForm input,.scriptureForm select,.scriptureForm textarea{width:100%;box-sizing:border-box;border:1px solid #d7e4da;border-radius:8px;padding:11px 12px;font:inherit;font-size:13px;color:#183c27;background:white}
        .lookupRow{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}.lookupButton,.primaryButton,.clearButton{display:flex;align-items:center;justify-content:center;gap:7px;border:0;border-radius:9px;padding:11px 13px;font-weight:700;cursor:pointer}
        .lookupButton{background:#e7f4e9;color:#28623b;font-size:12px}.primaryButton{background:#176b3a;color:white}.clearButton{background:#edf2ee;color:#52675a}.primaryButton:disabled,.clearButton:disabled,.lookupButton:disabled{opacity:.55}
        .formActions{display:flex;gap:9px;flex-wrap:wrap}.hint{font-size:11px;line-height:1.6;color:#829287;margin:15px 0 0}
        .previewPanel{position:sticky;top:20px}.previewTop{display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:800;letter-spacing:1px;color:#39734c}.previewTop span:first-child{display:flex;align-items:center;gap:6px}.on,.off{padding:6px 9px;border-radius:20px;background:#e1f3e5;color:#23623a}.off{background:#edf1ed;color:#65756a}
        .previewBody{margin:16px 0;padding:28px 20px;min-height:260px;border-radius:12px;background:linear-gradient(145deg,#f0f7f1,#e4f1e7);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#34734a}
        .previewBody h2{font-size:20px;color:#183c27;margin:16px 0 8px}.previewBody p{font-size:15px;line-height:1.8;color:#385b42;white-space:pre-wrap}.previewBody small{color:#71947d;font-weight:800}
        .openProjection{display:flex;justify-content:center;align-items:center;gap:7px;text-decoration:none;color:#267343;font-size:12px;font-weight:700;padding:11px;border:1px solid #dce9df;border-radius:9px}
        .projectionHelp{display:flex;gap:10px;margin-top:18px;color:#39734c}.projectionHelp b{font-size:12px;color:#315b3d}.projectionHelp p{font-size:11px;line-height:1.6;color:#718778;margin:5px 0}
        @media(max-width:850px){.scriptureLayout{grid-template-columns:1fr}.previewPanel{position:static}}@media(max-width:550px){.scripturePage{padding:0 16px 35px}.scriptureHero{padding:25px 22px}.heroIcon{display:none}.departmentTag{font-size:8px}.panel{padding:17px}.lookupRow{grid-template-columns:1fr}}
      `}</style>
    </main>
  );
}
