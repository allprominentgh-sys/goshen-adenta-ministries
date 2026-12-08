"use client";
import { FormEvent, useEffect, useState } from "react";
import { CalendarDays, ImagePlus } from "lucide-react";

type Banner = { id: string; title: string; starts_at: string; image_url: string; is_published: boolean };
export default function EventBannerStudio() {
  const [form, setForm] = useState({ title: "", description: "", starts_at: "", ends_at: "", venue: "", image_url: "", is_published: true });
  const [banners, setBanners] = useState<Banner[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function load() { const r = await fetch("/api/media/banners"); const d = await r.json(); if (r.ok) setBanners(d.banners || []); }
  useEffect(() => { load().catch(() => {}); }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const r = await fetch("/api/media/banners", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const d = await r.json(); if (!r.ok) throw new Error(d.error || "Could not save banner.");
      setMessage("Event banner saved."); setForm({ title: "", description: "", starts_at: "", ends_at: "", venue: "", image_url: "", is_published: true }); await load();
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save banner."); }
    finally { setBusy(false); }
  }
  return <section id="event-banners" className="adminForm" style={{ marginTop: 24 }}>
    <h2><ImagePlus size={19}/> Event banner posting</h2>
    <p>Publish event artwork with the event date, time and venue.</p>
    <form onSubmit={submit}>
      <label>Event title<input required minLength={3} maxLength={200} value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Annual Thanksgiving Service"/></label>
      <label>Banner image URL (HTTPS)<input type="url" required value={form.image_url} onChange={e=>setForm({...form,image_url:e.target.value})} placeholder="https://..."/></label>
      <label>Event description<textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} maxLength={3000}/></label>
      <label>Venue<input value={form.venue} onChange={e=>setForm({...form,venue:e.target.value})} placeholder="Church auditorium"/></label>
      <label>Event date and start time<input type="datetime-local" required value={form.starts_at} onChange={e=>setForm({...form,starts_at:e.target.value})}/></label>
      <label>End date and time (optional)<input type="datetime-local" value={form.ends_at} onChange={e=>setForm({...form,ends_at:e.target.value})}/></label>
      <label className="checkLine"><input type="checkbox" checked={form.is_published} onChange={e=>setForm({...form,is_published:e.target.checked})}/> Publish banner immediately</label>
      <button disabled={busy}><CalendarDays size={15}/> {busy ? "Saving…" : "Save event banner"}</button>
    </form>
    {message && <p role="status">{message}</p>}
    <h3 style={{marginTop:24}}>Recent event banners</h3>
    {banners.length ? banners.map(b=><div key={b.id} style={{padding:"10px 0",borderTop:"1px solid #e7ddd7"}}><strong>{b.title}</strong><p style={{fontSize:12,color:"#786d77"}}>{new Date(b.starts_at).toLocaleString()} · {b.is_published ? "Published" : "Draft"}</p></div>) : <p>No event banners have been posted yet.</p>}
  </section>;
}
