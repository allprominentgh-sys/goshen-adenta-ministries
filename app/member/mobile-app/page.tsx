"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BookOpen, CalendarDays, Church, Coins, Headphones, HeartHandshake, LogOut, Megaphone, Radio, UserRound, Video, ChevronRight, HandHeart } from "lucide-react";

type MemberData = { member?: { name?: string }; announcements?: {id:string;title:string;body:string}[]; events?: {id:string;title:string;starts_at:string;venue?:string}[]; episodes?: {id:string;title:string;speaker?:string;description?:string;audio_url?:string;external_url?:string}[] };

const shortcuts = [
  { title:"Announcements", Icon:Megaphone, href:"/member#church-updates" },
  { title:"Events & Programmes", Icon:CalendarDays, href:"/member#upcoming-events" },
  { title:"Sermons (Media)", Icon:Video, href:"/member/mobile-app/media" },
  { title:"Prayer Requests", Icon:HeartHandshake, href:"/member#prayer" },
  { title:"Giving & Donations", Icon:Coins, href:"/member/giving" },
  { title:"Member Directory", Icon:UserRound, href:"/member/directory" },
  { title:"Attendance", Icon:BookOpen, href:"/member/attendance" },
  { title:"My Profile", Icon:UserRound, href:"/member/profile" },
  { title:"More", Icon:Church, href:"/member" },
];

export default function GoshenMobileAppPage() {
  const router=useRouter();
  const [data,setData]=useState<MemberData|null>(null);
  const [loading,setLoading]=useState(true);
  const [unread,setUnread]=useState(0);
  useEffect(()=>{
    let active=true;
    Promise.all([
      fetch("/api/member/me",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Please sign in.");return d;}),
      fetch("/api/member/notifications",{cache:"no-store"}).then(r=>r.ok?r.json():{unread:0})
    ]).then(([member,notice])=>{if(active){setData(member);setUnread(notice.unread||0);}})
      .catch(()=>{if(active)router.replace("/member/login?next=/member/mobile-app");})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[router]);
  async function signOut(){await fetch("/api/member/logout",{method:"POST"});router.replace("/member/login");}
  if(loading)return <main className="appLoading"><Church size={38}/><p>Opening your Goshen community…</p></main>;
  if(!data)return <main className="appLoading">Taking you to secure sign in…</main>;
  const firstName=data.member?.name?.trim().split(/\s+/)[0]||"Member";
  const nextEvent=data.events?.[0];
  return <main className="goshenApp">
    <section className="appHero">
      <header className="appHeader">
        <a href="/member/mobile-app" className="appBrand"><span className="brandMark"><Church size={22}/></span><span><b>GOSHEN</b><small>INTERNATIONAL MINISTRIES · ADENTA</small></span></a>
        <div className="headerActions"><a className="noticeBtn" href="/member#notifications" aria-label="Notifications"><Bell size={21}/>{unread>0&&<i/>}</a><button className="logoutBtn" onClick={signOut} aria-label="Sign out"><LogOut size={18}/></button></div>
      </header>
      <div className="greeting"><span className="avatar">{firstName.slice(0,1).toUpperCase()}</span><div><small>GOOD DAY,</small><h1>{firstName}</h1><p>Welcome to your church family.</p></div></div>
      <div className="heroGlow"/>
    </section>
    <section className="appBody">
      <div className="quickGrid">
        {shortcuts.map(({title,Icon,href})=><a href={href} className="quickTile" key={title}><Icon size={27}/><b>{title}</b></a>)}
      </div>
      <section className="featuredEvent">
        <div className="eventTag">UPCOMING</div>
        <div className="eventInfo"><h2>{nextEvent?.title||"Sunday Worship Service"}</h2><p><CalendarDays size={15}/>{nextEvent?new Date(nextEvent.starts_at).toLocaleDateString("en-GH",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"Join us this Sunday"}</p><p><Church size={15}/>{nextEvent?.venue||"Goshen Ministries · Adenta"}</p></div>
        <a href="/member#upcoming-events" className="eventAction">View programme <ChevronRight size={15}/></a>
      </section>
      <div className="sectionTitle"><div><small>STAY CONNECTED</small><h2>Church updates</h2></div><a href="/member#church-updates">See all</a></div>
      {data.announcements?.length?data.announcements.slice(0,2).map(a=><article className="updateCard" key={a.id}><Megaphone size={19}/><div><b>{a.title}</b><p>{a.body}</p></div></article>):<p className="emptyState">Church announcements and important updates will appear here.</p>}
      <div className="sectionTitle"><div><small>WATCH & LISTEN</small><h2>Latest sermons</h2></div><a href="/member/mobile-app/media">See all</a></div>
      {data.episodes?.length?data.episodes.slice(0,2).map(e=><a className="sermonRow" href="/member/mobile-app/media" key={e.id}><span className="playThumb"><Video size={23}/></span><span><b>{e.title}</b><small>{e.speaker||"Goshen Ministries, Adenta"}</small></span><ChevronRight size={18}/></a>):<a className="sermonRow" href="/member/mobile-app/media"><span className="playThumb"><Video size={23}/></span><span><b>Sermons & Media</b><small>Watch sermons and listen to teachings</small></span><ChevronRight size={18}/></a>}
    </section>
    <nav className="appBottomNav"><a className="active" href="/member/mobile-app"><Church/><small>Home</small></a><a href="/member/mobile-app/media"><Video/><small>Media</small></a><a href="/member/giving"><HandHeart/><small>Giving</small></a><a href="/member#upcoming-events"><CalendarDays/><small>Events</small></a><a href="/member/profile"><UserRound/><small>Profile</small></a></nav>
    <style jsx>{`
      .goshenApp{--purple:#4a087e;--deep:#28063f;--gold:#d9b46f;min-height:100svh;background:#f8f6fa;color:#21172a;padding-bottom:88px;font-family:Arial,sans-serif}
      .appHero{position:relative;overflow:hidden;padding:0 20px 36px;background:linear-gradient(125deg,#2b0644,#6e20a4 72%,#a05ad0);color:white}
      .appHero:after{content:"";position:absolute;inset:auto -15% -80px 25%;height:210px;border-radius:50%;background:radial-gradient(ellipse,#e2b5ff55,transparent 68%);pointer-events:none}
      .appHeader{height:76px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1}
      .appBrand{display:flex;align-items:center;gap:10px;color:white;text-decoration:none}.brandMark{width:39px;height:39px;border:1px solid var(--gold);border-radius:50%;display:grid;place-items:center;color:var(--gold)}.appBrand b,.appBrand small{display:block}.appBrand b{font-size:14px;letter-spacing:2px}.appBrand small{font-size:7px;letter-spacing:1.3px;margin-top:4px;color:#e7d6f1}
      .headerActions{display:flex;align-items:center;gap:10px}.noticeBtn,.logoutBtn{position:relative;width:38px;height:38px;display:grid;place-items:center;border:1px solid #ffffff44;border-radius:50%;color:white;background:#ffffff14}.noticeBtn i{position:absolute;right:7px;top:6px;width:7px;height:7px;border-radius:50%;background:#ffcb5b}.logoutBtn{cursor:pointer}
      .greeting{position:relative;z-index:1;display:flex;align-items:center;gap:14px;padding:27px 0 3px}.avatar{width:57px;height:57px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(145deg,#f7dca6,#b77c39);border:2px solid #fff8;color:#42115f;font-size:23px;font-weight:800}.greeting small{font-size:10px;letter-spacing:2px;color:#e6c8f4}.greeting h1{font-size:25px;margin:4px 0;font-weight:750}.greeting p{margin:0;color:#e8d9ef;font-size:12px}
      .appBody{max-width:720px;margin:-14px auto 0;position:relative;z-index:2;padding:0 14px}
      .quickGrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;padding:12px;background:#fff;border-radius:20px;box-shadow:0 12px 36px #2c0a3a18}
      .quickTile{min-height:106px;padding:12px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center;background:#fbf9fd;border:1px solid #f0eaf5;border-radius:15px;text-decoration:none;color:var(--purple);transition:transform .18s,box-shadow .18s}.quickTile:active{transform:scale(.97)}.quickTile b{font-size:11px;line-height:1.25;color:#2e2037}
      .featuredEvent{margin-top:19px;padding:19px;border-radius:17px;color:white;background:linear-gradient(110deg,#2e0649,#7718a9 68%,#a14bc3);box-shadow:0 10px 24px #4b087e22}.eventTag{display:inline-block;padding:5px 10px;border-radius:20px;background:#ffffff24;color:#f8d990;font-size:9px;font-weight:800;letter-spacing:1px}.eventInfo h2{font:700 23px/1.15 Georgia,serif;margin:12px 0}.eventInfo p{display:flex;align-items:center;gap:8px;font-size:11px;color:#f0e5f6;margin:8px 0}.eventAction{display:inline-flex;align-items:center;gap:5px;margin-top:8px;padding:9px 13px;border-radius:20px;background:#fff;color:#4a087e;text-decoration:none;font-size:10px;font-weight:800}
      .sectionTitle{display:flex;align-items:end;justify-content:space-between;margin:27px 3px 12px}.sectionTitle small{font-size:8px;letter-spacing:1.8px;color:#9a7aaa;font-weight:800}.sectionTitle h2{font:700 21px Georgia,serif;color:#321244;margin:5px 0 0}.sectionTitle>a{font-size:11px;color:#6c2697;text-decoration:none;font-weight:700}
      .updateCard,.sermonRow{display:flex;align-items:flex-start;gap:12px;background:white;border:1px solid #eee7f2;border-radius:12px;padding:13px;margin-bottom:9px;color:#4b1871}.updateCard>div{min-width:0}.updateCard b,.sermonRow b{font-size:12px;color:#2e1b39}.updateCard p{font-size:10px;line-height:1.5;color:#786c7d;margin:5px 0 0}.emptyState{font-size:11px;color:#897d8d;padding:12px 3px}
      .sermonRow{align-items:center;text-decoration:none}.playThumb{width:54px;height:45px;border-radius:9px;display:grid;place-items:center;background:linear-gradient(135deg,#34064e,#8b35b7);color:#fff;flex:none}.sermonRow>span:nth-child(2){display:grid;gap:5px;flex:1}.sermonRow small{font-size:10px;color:#827487}.sermonRow>svg{color:#a38ba9}
      .appBottomNav{position:fixed;z-index:10;left:0;right:0;bottom:0;height:68px;padding:7px 5px max(7px,env(safe-area-inset-bottom));display:flex;justify-content:space-around;background:#ffffffed;border-top:1px solid #eee5f1;backdrop-filter:blur(14px)}.appBottomNav a{min-width:50px;display:grid;align-content:center;justify-items:center;gap:4px;color:#75677d;text-decoration:none}.appBottomNav a.active{color:#650c9a}.appBottomNav svg{width:19px;height:19px}.appBottomNav small{font-size:9px;font-weight:700}
      @media(min-width:700px){.goshenApp{max-width:480px;margin:20px auto;min-height:calc(100svh - 40px);border:1px solid #e8dfea;border-radius:25px;overflow:hidden;box-shadow:0 20px 70px #28103320}.appBottomNav{left:50%;right:auto;transform:translateX(-50%);width:480px;border-radius:0 0 25px 25px}}
    `}</style>
  </main>;
}
