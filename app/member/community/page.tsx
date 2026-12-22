"use client";
import { useEffect, useState } from "react";
import { Church, LogOut, Headphones, Megaphone, CalendarDays, Bell, CheckCheck, BookOpen, Radio, UserRound, Sparkles } from "lucide-react";

type Data = { member: { name: string }; episodes: any[]; announcements: any[]; events: any[] };
export default function MemberHome() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [careMessage, setCareMessage] = useState("");
  const [careBusy, setCareBusy] = useState(false);
  const [myCare, setMyCare] = useState<{prayers:any[];testimonies:any[]}>({prayers:[],testimonies:[]});
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unread, setUnread] = useState(0);
  const [pushState, setPushState] = useState("checking");
  useEffect(() => {
    fetch("/api/member/me", { cache: "no-store" }).then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to load member portal.");
      setData(d);
    }).catch(e => setError(e.message));
  }, []);
  async function loadNotifications() {
    const r = await fetch("/api/member/notifications", { cache: "no-store" });
    if (r.ok) { const d = await r.json(); setNotifications(d.notifications || []); setUnread(d.unread || 0); }
  }
  useEffect(() => {
    loadNotifications().catch(() => {});
    const timer = window.setInterval(() => loadNotifications().catch(() => {}), 60000);
    return () => window.clearInterval(timer);
  }, []);
  async function markNotificationRead(id?: string) {
    const r = await fetch("/api/member/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(id ? { id } : { all: true }) });
    if (r.ok) await loadNotifications();
  }
  async function loadMyCare() { const r = await fetch("/api/member/care", { cache: "no-store" }); if (r.ok) { const d = await r.json(); setMyCare({ prayers: d.prayers || [], testimonies: d.testimonies || [] }); } }
  useEffect(() => { loadMyCare().catch(() => {}); }, []);
  async function submitCare(e: React.FormEvent<HTMLFormElement>, kind: "prayer" | "testimony") {
    e.preventDefault(); setCareBusy(true); setCareMessage("");
    const form = e.currentTarget; const values = new FormData(form);
    const payload = kind === "prayer" ? { kind, request: values.get("request") } : { kind, title: values.get("title"), body: values.get("body") };
    try { const r = await fetch("/api/member/care", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); const d = await r.json(); if (!r.ok) throw new Error(d.error || "Submission failed."); setCareMessage(d.message); form.reset(); await loadMyCare(); } catch (e) { setCareMessage(e instanceof Error ? e.message : "Submission failed."); } finally { setCareBusy(false); }
  }
  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) { setPushState("unsupported"); return; }
    navigator.serviceWorker.register("/sw.js").then(async registration => {
      const existing = await registration.pushManager.getSubscription();
      setPushState(existing ? "enabled" : Notification.permission === "denied" ? "blocked" : "disabled");
    }).catch(() => setPushState("unsupported"));
  }, []);
  function decodeVapidKey(value: string) {
    const padding = "=".repeat((4 - value.length % 4) % 4);
    const raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, char => char.charCodeAt(0));
  }
  async function togglePush() {
    try {
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) { setPushState("unsupported"); return; }
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      if (existing) {
        await existing.unsubscribe();
        await fetch("/api/member/push-subscription", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: existing.endpoint }) });
        setPushState("disabled");
        return;
      }
      const permission = await Notification.requestPermission();
      if (permission !== "granted") { setPushState(permission === "denied" ? "blocked" : "disabled"); return; }
      const keyResponse = await fetch("/api/member/push-subscription", { cache: "no-store" });
      const keyData = await keyResponse.json();
      if (!keyData.publicKey) throw new Error("Push notifications are not configured yet.");
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeVapidKey(keyData.publicKey) });
      const saved = await fetch("/api/member/push-subscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription }) });
      if (!saved.ok) throw new Error("Could not save your notification preference.");
      setPushState("enabled");
    } catch (e) { setCareMessage(e instanceof Error ? e.message : "Could not update notification settings."); }
  }
  async function signOut() {
    await fetch("/api/member/logout", { method: "POST" });
    window.location.replace("/member/login");
  }
  return <main className="memberHome">
    <header><a href="/member" className="brand"><Church /><span><b>GOSHEN MINISTRIES</b><small>ADENTA BRANCH · MEMBER COMMUNITY</small></span></a><button onClick={signOut}><LogOut size={16}/> Sign out</button></header>
    {error && <p className="error">{error}</p>}
    {!data && !error && <p className="loading">Loading your member portal…</p>}
    {data && <>
      <section className="welcome"><span>MEMBER PORTAL</span><h1>Welcome, {data.member.name}.</h1><p>Stay connected with church life, messages and the Goshen community.</p></section>
      <section className="section notifications"><div className="notificationHeading"><h2><Bell size={19}/> Notifications {unread > 0 && <span className="unreadCount">{unread}</span>}</h2><div className="notificationActions"><button onClick={togglePush} disabled={pushState === "checking" || pushState === "blocked" || pushState === "unsupported"}>{pushState === "enabled" ? "Turn off push alerts" : pushState === "checking" ? "Checking…" : pushState === "blocked" ? "Notifications blocked in browser" : pushState === "unsupported" ? "Push unavailable on this browser" : "Enable push alerts"}</button>{unread > 0 && <button onClick={() => markNotificationRead()}><CheckCheck size={15}/> Mark all read</button>}</div></div>{notifications.length ? notifications.map(n => <article className={"notification " + (n.read_at ? "read" : "unread")} key={n.id}><div><b>{n.title}</b><p>{n.message}</p><small>{new Date(n.created_at).toLocaleString("en-GB")}</small></div>{!n.read_at && <button onClick={() => markNotificationRead(n.id)}>Mark read</button>}</article>) : <p className="empty">You’ll see programme announcements, new podcast alerts and live radio notices here.</p>}</section>
      <section className="memberServices" aria-label="Member resources">
        <a href="/member/bible"><BookOpen/><b>Daily Bible</b><small>Read the daily scripture.</small></a>
        <a href="/member/devotionals"><Sparkles/><b>Devotionals</b><small>Daily reflections and prayer.</small></a>
        <a href="/member/podcasts"><Headphones/><b>Podcasts</b><small>Listen to sermons and teachings.</small></a>
        <a href="/member/radio"><Radio/><b>Live Radio</b><small>Listen to church radio.</small></a>
        <a href="/member/profile"><UserRound/><b>My Profile</b><small>View your member details.</small></a>
        <a href="#church-updates"><Megaphone/><b>Church Updates</b><small>Read published announcements.</small></a>
        <a href="#upcoming-events"><CalendarDays/><b>Events & Services</b><small>View upcoming programmes.</small></a>
      </section>
      <section className="section" id="church-updates"><h2>Latest church updates</h2>{data.announcements.length ? data.announcements.map(a => <article className="item" key={a.id}><h3>{a.title}</h3><p>{a.body}</p></article>) : <p className="empty">No new announcements at the moment.</p>}</section>
      <section className="section" id="upcoming-events"><h2>Upcoming events</h2>{data.events.length ? data.events.map(e => <article className="item" key={e.id}><h3>{e.title}</h3><p>{new Date(e.starts_at).toLocaleString()} {e.venue || ""}</p>{e.description && <p>{e.description}</p>}</article>) : <p className="empty">No upcoming events have been published.</p>}</section>
      <section className="section"><h2>Latest podcasts</h2>{data.episodes.length ? data.episodes.map(e => <article className="episode" key={e.id}><h3>{e.title}</h3><p>{e.speaker || "Goshen Ministries, Adenta Branch"}</p>{e.description && <p>{e.description}</p>}{e.audio_url && <audio controls preload="none" src={e.audio_url}/ >}{e.external_url && <a href={e.external_url} target="_blank" rel="noreferrer">Listen to episode</a>}</article>) : <p className="empty">No podcasts have been published yet.</p>}</section>
      <section className="section" id="prayer"><h2>Prayer request</h2><p className="empty">Send a confidential request directly to the pastoral team. Other members cannot see it.</p><form onSubmit={e => submitCare(e, "prayer")}><textarea name="request" required minLength={5} maxLength={5000} placeholder="Write your prayer request…" /><button disabled={careBusy}>Send confidential prayer request</button></form></section>
      <section className="section"><h2>Share a testimony</h2><p className="empty">Your testimony is private and requires pastoral review. It will not be published automatically.</p><form onSubmit={e => submitCare(e, "testimony")}><input name="title" required minLength={3} maxLength={180} placeholder="Testimony title" /><textarea name="body" required minLength={10} maxLength={8000} placeholder="Share your testimony…" /><button disabled={careBusy}>Submit testimony privately</button></form></section>
      {careMessage && <p className="note" role="status">{careMessage}</p>}
      <section className="section"><h2>My prayer requests</h2>{myCare.prayers.length ? myCare.prayers.map(p => <article className="item" key={p.id}><p>{p.request}</p><small>Status: {p.status} · {new Date(p.created_at).toLocaleString("en-GB")}</small></article>) : <p className="empty">You have not submitted a prayer request yet.</p>}</section>
      <section className="section"><h2>My testimonies</h2>{myCare.testimonies.length ? myCare.testimonies.map(t => <article className="item" key={t.id}><h3>{t.title}</h3><p>{t.body}</p><small>Review: {t.review_status} · {new Date(t.created_at).toLocaleString("en-GB")}</small></article>) : <p className="empty">You have not submitted a testimony yet.</p>}</section>
    </>}
    <style jsx>{`
      .memberHome{min-height:100vh;background:#f2f6fc;color:#203f78;padding:0 max(18px,calc((100vw - 1120px)/2))}
      header{height:78px;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #dbe5f3}
      .brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:#203f78}.brand b,.brand small{display:block}.brand small{font-size:9px;letter-spacing:1.5px;margin-top:4px}
      header button{display:flex;align-items:center;gap:7px;background:white;border:1px solid #dbe5f3;color:#203f78;padding:10px 13px;cursor:pointer}
      .welcome{padding:45px 0 30px}.welcome span{font-size:10px;letter-spacing:2px;font-weight:800;color:#456fba}.welcome h1{font:500 clamp(32px,5vw,48px) Georgia,serif;margin:12px 0}.welcome p,.item p,.episode p{color:#667794;line-height:1.6}
      .memberServices{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:13px}.memberServices a{display:grid;gap:9px;align-content:start;min-height:116px;padding:18px;background:#fff;border:1px solid #dbe5f3;border-radius:10px;text-decoration:none;color:#203f78;transition:border-color .18s,transform .18s}.memberServices a:hover{border-color:#456fba;transform:translateY(-2px)}.memberServices svg{color:#456fba;width:22px;height:22px}.memberServices b{font-size:14px}.memberServices small,.empty,.loading,.note{font-size:12px;color:#71819c;line-height:1.5}
      .section{margin-top:18px}.section h2{font:500 23px Georgia,serif;margin:0 0 14px}.section form{display:grid;gap:10px;margin-top:12px}.section textarea,.section input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #dbe5f3;border-radius:6px;font:inherit;color:#203f78;background:#fff}.section textarea{min-height:110px;resize:vertical}.section form button{justify-self:start;background:#203f78;color:white;border:0;border-radius:5px;padding:11px 16px;cursor:pointer}.section form button:disabled{opacity:.6}.item,.episode{padding:15px 0;border-top:1px solid #edf1f7}.item h3,.episode h3{margin:0 0 7px;font-size:15px}.item p,.episode p{font-size:13px;margin:5px 0}.item small{font-size:11px;color:#71819c}.episode audio{width:100%;max-width:450px}.episode a{display:block;color:#315a9e;font-size:12px;margin-top:8px}
      .notificationHeading{display:flex;align-items:center;justify-content:space-between;gap:12px}.notificationHeading h2{display:flex;align-items:center;gap:8px}.notificationActions{display:flex;gap:8px;flex-wrap:wrap}.notificationHeading button,.notification button{display:flex;align-items:center;gap:6px;background:#fff;border:1px solid #dbe5f3;color:#203f78;border-radius:5px;padding:8px 10px;cursor:pointer;font-size:11px}.notification{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px 0;border-top:1px solid #edf1f7}.notification.unread{border-left:3px solid #456fba;padding-left:10px}.notification p{font-size:12px;color:#667794;margin:5px 0}.notification small{font-size:10px;color:#71819c}.unreadCount{display:inline-grid;place-items:center;min-width:20px;height:20px;border-radius:50%;background:#56364f;color:#fff;font:700 11px Arial}
      @media(max-width:650px){.memberServices{grid-template-columns:repeat(2,minmax(0,1fr))}.memberHome{padding:0 16px}.notification{align-items:flex-start}.notificationHeading{align-items:flex-start}}
    `}</style>
  </main>;
}
