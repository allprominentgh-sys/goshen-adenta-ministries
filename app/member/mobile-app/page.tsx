"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen, CalendarDays, Headphones, Bell, Radio, UserRound,
  HeartHandshake, LogOut, ChevronRight, Church, Sparkles
} from "lucide-react";

type MemberData = {
  member?: { name?: string };
  announcements?: { id: string; title: string; body: string }[];
  events?: { id: string; title: string; starts_at: string; venue?: string }[];
};

const services = [
  { title: "Daily Bible", detail: "Read and reflect on Scripture", href: "/member/bible", Icon: BookOpen },
  { title: "Devotionals", detail: "Grow through daily reflections", href: "/member/devotionals", Icon: Sparkles },
  { title: "Podcasts", detail: "Listen to sermons and teachings", href: "/member/podcasts", Icon: Headphones },
  { title: "Live Radio", detail: "Listen to Goshen Radio", href: "/member/radio", Icon: Radio },
  { title: "My Profile", detail: "View your member information", href: "/member/profile", Icon: UserRound },
  { title: "Prayer & Care", detail: "Share a prayer request or testimony", href: "/member#prayer", Icon: HeartHandshake },
  { title: "Notifications", detail: "Stay informed about church life", href: "/member#notifications", Icon: Bell },
  { title: "Church Events", detail: "See upcoming services and events", href: "/member#upcoming-events", Icon: CalendarDays },
];

export default function GoshenMobileAppPage() {
  const router = useRouter();
  const [data, setData] = useState<MemberData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/member/me", { cache: "no-store" })
      .then(async response => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Please sign in to continue.");
        if (active) setData(result);
      })
      .catch(() => {
        if (active) router.replace("/member/login?next=/member/mobile-app");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    await fetch("/api/member/logout", { method: "POST" });
    router.replace("/member/login");
  }

  if (loading) return <main className="mobileApp loading"><div className="seal"><Church size={34}/></div><p>Opening your Goshen community…</p></main>;
  if (!data) return <main className="mobileApp loading"><p>{error || "Taking you to secure sign in…"}</p></main>;

  return (
    <main className="mobileApp">
      <header className="top">
        <a className="brand" href="/member/mobile-app" aria-label="Goshen Ministries Adenta home">
          <span className="seal"><Church size={27}/></span>
          <span><b>GOSHEN MINISTRIES</b><small>ADENTA BRANCH</small></span>
        </a>
        <button className="logout" onClick={signOut} aria-label="Sign out"><LogOut size={18}/></button>
      </header>

      <section className="welcome">
        <span className="eyebrow">YOUR CHURCH COMMUNITY</span>
        <h1>Welcome{data.member?.name ? `, ${data.member.name.split(" ")[0]}` : ""}.</h1>
        <p>Stay connected, grow in faith and be part of what God is doing at Goshen.</p>
        <a className="scripture" href="/member/bible">
          <span>GROW IN THE WORD</span>
          <strong>Make room for the Word every day.</strong>
          <small>Open Daily Bible <ChevronRight size={14}/></small>
        </a>
      </section>

      <section className="content">
        <div className="sectionHeading"><div><span className="eyebrow">YOUR COMMUNITY</span><h2>Explore Goshen</h2></div></div>
        <div className="serviceGrid">
          {services.map(({title,detail,href,Icon}) => (
            <a className="service" href={href} key={title}>
              <span className="serviceIcon"><Icon size={21}/></span>
              <span className="serviceText"><b>{title}</b><small>{detail}</small></span>
              <ChevronRight className="arrow" size={17}/>
            </a>
          ))}
        </div>

        <section className="updates" id="updates">
          <div className="sectionHeading"><div><span className="eyebrow">WHAT'S HAPPENING</span><h2>Church updates</h2></div></div>
          {data.announcements?.length ? data.announcements.slice(0,3).map(item => (
            <article className="update" key={item.id}><b>{item.title}</b><p>{item.body}</p></article>
          )) : <p className="empty">New church announcements will appear here.</p>}
        </section>
        <section className="updates">
          <div className="sectionHeading"><div><span className="eyebrow">SAVE THE DATE</span><h2>Upcoming events</h2></div></div>
          {data.events?.length ? data.events.slice(0,3).map(event => (
            <article className="update" key={event.id}><b>{event.title}</b><p>{new Date(event.starts_at).toLocaleString("en-GH",{dateStyle:"medium",timeStyle:"short"})}{event.venue ? ` · ${event.venue}` : ""}</p></article>
          )) : <p className="empty">Upcoming church programmes will appear here.</p>}
        </section>
      </section>

      <nav className="bottomNav" aria-label="Member app navigation">
        <a className="selected" href="/member/mobile-app"><Church size={19}/><small>Home</small></a>
        <a href="/member/bible"><BookOpen size={19}/><small>Bible</small></a>
        <a href="/member/podcasts"><Headphones size={19}/><small>Listen</small></a>
        <a href="/member/profile"><UserRound size={19}/><small>Profile</small></a>
      </nav>

      <style jsx>{`
        .mobileApp{--purple:#39243f;--purple2:#563b60;--gold:#d2ad70;--cream:#faf7f4;min-height:100svh;background:var(--cream);color:#302a32;padding-bottom:88px;font-family:Arial,sans-serif}
        .loading{display:grid;place-content:center;justify-items:center;gap:14px;color:var(--purple)}
        .top{height:76px;padding:0 20px;display:flex;align-items:center;justify-content:space-between;background:#fff;border-bottom:1px solid #eee6ed}
        .brand{display:flex;align-items:center;gap:11px;text-decoration:none;color:var(--purple)}
        .brand b,.brand small{display:block}.brand b{font-size:13px;letter-spacing:1.1px}.brand small{font-size:9px;letter-spacing:2.4px;color:#927b91;margin-top:4px}
        .seal{width:43px;height:43px;border:1px solid var(--gold);border-radius:50%;display:grid;place-items:center;color:var(--gold);background:#fff}
        .logout{width:40px;height:40px;border:1px solid #eee5eb;border-radius:50%;background:#fff;color:var(--purple);display:grid;place-items:center}
        .welcome{padding:35px 22px 26px;background:linear-gradient(145deg,#38223f,#63476a);color:white}
        .eyebrow{font-size:9px;letter-spacing:2px;font-weight:800;color:var(--gold)}
        h1{font-size:34px;line-height:1.15;margin:13px 0 9px;letter-spacing:-.7px}
        .welcome>p{font-size:13px;line-height:1.7;color:#e5dce7;max-width:330px;margin:0}
        .scripture{display:grid;gap:9px;margin-top:25px;padding:18px;background:#fff;color:var(--purple);text-decoration:none;border-left:3px solid var(--gold);border-radius:4px}
        .scripture span{font-size:9px;letter-spacing:1.7px;color:#98784c;font-weight:800}.scripture strong{font:600 17px/1.4 Georgia,serif}.scripture small{display:flex;align-items:center;color:#755b7a;font-size:11px;font-weight:700}
        .content{padding:28px 18px 24px;max-width:680px;margin:auto}
        .sectionHeading{display:flex;justify-content:space-between;align-items:end;margin:0 2px 15px}
        h2{font:600 23px Georgia,serif;color:var(--purple);margin:6px 0 0}
        .serviceGrid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
        .service{min-width:0;min-height:116px;padding:14px 11px;display:grid;grid-template-columns:34px 1fr 12px;align-items:start;gap:8px;background:white;border:1px solid #eee5eb;border-radius:9px;text-decoration:none;color:#342c36}
        .serviceIcon{width:34px;height:34px;border-radius:9px;background:#f3edf3;color:var(--purple2);display:grid;place-items:center}
        .serviceText{display:grid;gap:6px;min-width:0}.serviceText b{font-size:12px;color:var(--purple)}.serviceText small{font-size:10px;line-height:1.45;color:#817681}
        .arrow{color:#b49baf;margin-top:8px}
        .updates{margin-top:29px}.update{padding:14px 2px;border-top:1px solid #e9e0e7}.update b{font-size:13px;color:var(--purple)}.update p,.empty{font-size:11px;line-height:1.6;color:#807681;margin:6px 0 0}
        .bottomNav{position:fixed;z-index:20;bottom:0;left:0;right:0;height:68px;padding:7px 12px max(7px,env(safe-area-inset-bottom));display:flex;justify-content:space-around;background:rgba(255,255,255,.97);border-top:1px solid #e9e0e7;backdrop-filter:blur(12px)}
        .bottomNav a{min-width:54px;display:grid;justify-items:center;align-content:center;gap:4px;color:#897b8b;text-decoration:none}.bottomNav a.selected{color:var(--purple)}.bottomNav a.selected svg{color:#b58c4e}.bottomNav small{font-size:9px;font-weight:700}
        @media(min-width:700px){.mobileApp{max-width:480px;margin:20px auto;min-height:calc(100svh - 40px);border:1px solid #e8dfe7;border-radius:22px;overflow:hidden;box-shadow:0 18px 60px #35243a18}.bottomNav{left:50%;right:auto;transform:translateX(-50%);width:480px;border-radius:0 0 22px 22px}}
      `}</style>
    </main>
  );
}
