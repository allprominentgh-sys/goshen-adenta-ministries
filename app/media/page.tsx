"use client";

import Link from "next/link";
import {
  Camera, Headphones, Radio, Video, MonitorPlay, CalendarDays,
  Film, Mic2, Globe, LogOut, ArrowUpRight, Clapperboard,
} from "lucide-react";

const modules = [
  { title: "Gallery", description: "Upload, organise and publish church photographs and albums.", href: "/media/gallery", icon: Camera, label: "PHOTOGRAPHY" },
  { title: "Podcast Studio", description: "Create episodes, add descriptions and manage published podcasts.", href: "/media/podcast", icon: Headphones, label: "PODCAST" },
  { title: "Online Radio", description: "Manage radio streaming, broadcast schedules and programmes.", href: "/media/online-radio", icon: Radio, label: "RADIO" },
  { title: "Livestream", description: "Manage live broadcasts, YouTube connections and stream details.", href: "/media/livestream", icon: Video, label: "LIVE BROADCAST" },
  { title: "Scripture Projection", description: "Prepare and display Bible passages during church services.", href: "/media/scripture", icon: MonitorPlay, label: "PROJECTION" },
  { title: "Programme Banners", description: "Create and publish programme banners and media announcements.", href: "/media/programs", icon: CalendarDays, label: "ANNOUNCEMENTS" },
  { title: "Video Production", description: "Organise video projects, service recordings and finished content.", href: "/media/video-production", icon: Film, label: "VIDEO" },
  { title: "Audio Production", description: "Manage audio recordings, editing and production resources.", href: "/media/audio-production", icon: Mic2, label: "AUDIO" },
];

export default function MediaDashboard() {
  return (
    <main className="mediaPage">
      <header className="mediaHeader">
        <Link href="/media" className="mediaBrand">
          <span className="mediaBrandIcon"><Clapperboard size={21} /></span>
          <span><strong>GOSHEN MINISTRIES</strong><small>ADENTA BRANCH · MEDIA DEPARTMENT</small></span>
        </Link>
        <nav className="mediaNav">
          <Link href="/" target="_blank" className="mediaWebsite"><Globe size={16} /> View Website <ArrowUpRight size={14} /></Link>
          <form action="/api/admin/logout" method="post"><button className="mediaLogout"><LogOut size={16} /> Sign out</button></form>
        </nav>
      </header>

      <section className="mediaHero">
        <div>
          <span className="mediaEyebrow">MEDIA DEPARTMENT WORKSPACE</span>
          <h1>Welcome to the<br /><em>Media Centre.</em></h1>
          <p>One workspace for the church’s photography, broadcasting, production, projection and digital media operations.</p>
        </div>
        <div className="mediaHeroIcon"><Clapperboard size={76} strokeWidth={1.1} /></div>
      </section>

      <section className="mediaModules">
        <div className="mediaSectionHeading">
          <div><span className="mediaSectionLabel">YOUR WORKSPACE</span><h2>Media departments</h2></div>
          <span className="mediaCount">08 MODULES</span>
        </div>
        <div className="mediaGrid">
          {modules.map(({ title, description, href, icon: Icon, label }) => (
            <Link href={href} key={href} className="mediaCard">
              <div className="mediaCardTop"><span className="mediaCardIcon"><Icon size={23} /></span><ArrowUpRight size={18} /></div>
              <span className="mediaCardLabel">{label}</span>
              <h3>{title}</h3><p>{description}</p>
              <span className="mediaOpen">Open module →</span>
            </Link>
          ))}
        </div>
      </section>

      <footer className="mediaFooter"><span>Goshen Ministries, Adenta Branch</span><span>Media Department · Media operations</span></footer>

      <style jsx>{`
        .mediaPage{min-height:100vh;background:#f4f8f4;color:#183c27;padding:0 5%;font-family:inherit}
        .mediaHeader{min-height:82px;display:flex;align-items:center;justify-content:space-between;gap:18px;border-bottom:1px solid #dce9df}
        .mediaBrand{display:flex;align-items:center;gap:12px;color:#174b2c;text-decoration:none}
        .mediaBrandIcon{width:43px;height:43px;border-radius:12px;background:#176b3a;color:white;display:grid;place-items:center}
        .mediaBrand strong,.mediaBrand small{display:block}.mediaBrand small{font-size:9px;letter-spacing:1.2px;margin-top:3px}
        .mediaNav{display:flex;align-items:center;gap:20px}.mediaWebsite{display:flex;align-items:center;gap:7px;color:#28623b;text-decoration:none;font-size:13px;font-weight:600}
        .mediaLogout{display:flex;align-items:center;gap:7px;border:1px solid #d5e3d8;background:white;color:#315b3d;padding:10px 13px;border-radius:9px;cursor:pointer}
        .mediaHero{margin-top:35px;padding:42px 5%;border-radius:20px;background:linear-gradient(115deg,#124b2b,#217447);color:white;display:flex;justify-content:space-between;align-items:center;gap:24px;overflow:hidden}
        .mediaHero>div:first-child{max-width:650px}.mediaEyebrow{font-size:11px;font-weight:800;letter-spacing:2px;color:#b8e4c5}
        .mediaHero h1{font-size:clamp(32px,5vw,52px);line-height:1.08;margin:15px 0}.mediaHero h1 em{color:#a8e3b8;font-style:normal}
        .mediaHero p{max-width:570px;line-height:1.7;color:#e0f0e4;font-size:14px}
        .mediaHeroIcon{width:130px;height:130px;border-radius:50%;background:#ffffff17;display:grid;place-items:center;color:#c5efd0;flex-shrink:0}
        .mediaModules{padding:42px 0 55px}.mediaSectionHeading{display:flex;justify-content:space-between;align-items:end;margin-bottom:22px;gap:12px}
        .mediaSectionLabel{font-size:10px;letter-spacing:1.8px;color:#668b70;font-weight:800}.mediaSectionHeading h2{font-size:25px;margin:7px 0 0}
        .mediaCount{font-size:11px;font-weight:800;color:#39734c;background:#e2f0e5;padding:8px 11px;border-radius:20px}
        .mediaGrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(235px,1fr));gap:17px}
        .mediaCard{display:flex;flex-direction:column;min-height:210px;padding:21px;border:1px solid #dce9df;border-radius:15px;background:white;text-decoration:none;color:#183c27;transition:transform .18s,border-color .18s,box-shadow .18s}
        .mediaCard:hover{transform:translateY(-4px);border-color:#68a77c;box-shadow:0 12px 28px #14532d17}
        .mediaCardTop{display:flex;justify-content:space-between;align-items:center;margin-bottom:17px;color:#71947d}
        .mediaCardIcon{width:46px;height:46px;display:grid;place-items:center;background:#e7f4e9;color:#247343;border-radius:12px}
        .mediaCardLabel{font-size:9px;font-weight:800;letter-spacing:1.4px;color:#71947d}
        .mediaCard h3{font-size:18px;margin:8px 0}.mediaCard p{font-size:13px;line-height:1.6;color:#687d6e;margin:0 0 16px}
        .mediaOpen{margin-top:auto;color:#267343;font-weight:700;font-size:12px}
        .mediaFooter{border-top:1px solid #dce9df;padding:20px 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#718778;font-size:11px}
        @media(max-width:600px){.mediaPage{padding:0 18px}.mediaHeader{min-height:72px}.mediaWebsite{font-size:0;gap:0}.mediaWebsite svg{width:19px;height:19px}.mediaNav{gap:12px}.mediaHero{padding:30px 24px}.mediaHeroIcon{display:none}.mediaHero p{font-size:13px}.mediaSectionHeading h2{font-size:21px}}
      `}</style>
    </main>
  );
}
