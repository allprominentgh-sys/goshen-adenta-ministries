"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Megaphone, CalendarDays, Video, HandHeart, Users, UserRound, Grid2X2, Church, ChevronRight, LogOut, PlayCircle, HeartHandshake, Image as ImageIcon } from "lucide-react";

type HomeContent={banners?:{id:number|string;title:string;subtitle?:string|null;image_url:string;button_label?:string|null;button_url?:string|null;starts_at?:string|null}[];photos?:{id:number|string;title?:string;alt_text?:string;caption?:string;image_url:string}[]};
type MemberData={member?:{name?:string};announcements?:{id:string;title:string;body:string}[];events?:{id:string;title:string;starts_at:string;venue?:string}[];episodes?:{id:string;title:string;speaker?:string;description?:string;audio_url?:string;external_url?:string}[]};
const shortcuts=[
 {title:"Announcements",Icon:Megaphone,href:"/member/community#church-updates"},
 {title:"Events & Programmes",Icon:CalendarDays,href:"/member/community#upcoming-events"},
 {title:"Sermons (Media)",Icon:Video,href:"/member/mobile-app/media"},
 {title:"Giving & Donations",Icon:HandHeart,href:"/member/community"},
 {title:"More",Icon:Grid2X2,more:true}
];
const moreShortcuts=[
 {title:"My Profile",Icon:UserRound,href:"/member/profile"},
 {title:"Prayer Requests",Icon:HeartHandshake,href:"/member/community#prayer"},
 {title:"Member Directory",Icon:Users,href:"/member/directory"}
];
export default function GoshenMobileAppPage(){
 const router=useRouter();const [data,setData]=useState<MemberData|null>(null);const [loading,setLoading]=useState(true);const [unread,setUnread]=useState(0);const [showMore,setShowMore]=useState(false);const [homeContent,setHomeContent]=useState<HomeContent>({});const bannerRailRef=useRef<HTMLElement|null>(null);const [bannerPaused,setBannerPaused]=useState(false);
 useEffect(()=>{let active=true;
  fetch("/api/member/me",{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Please sign in.");if(active){setData(d);setLoading(false);}}).catch(()=>{if(active)router.replace("/member/mobile-app/welcome");});
  fetch("/api/member/home-content",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(active&&d)setHomeContent(d);}).catch(()=>{});
  fetch("/api/member/notifications",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{if(active&&d)setUnread(d.unread||0);}).catch(()=>{});
  return()=>{active=false;};
 },[router]);
 useEffect(()=>{
  const count=homeContent.banners?.length||0;
  if(count<2||bannerPaused)return;
  const timer=window.setInterval(()=>{
   const rail=bannerRailRef.current;
   if(!rail)return;
   const next=rail.scrollLeft+rail.clientWidth+11;
   if(next>=rail.scrollWidth-rail.clientWidth/2)rail.scrollTo({left:0,behavior:"smooth"});
   else rail.scrollBy({left:rail.clientWidth+11,behavior:"smooth"});
  },5500);
  return()=>window.clearInterval(timer);
 },[homeContent.banners?.length,bannerPaused]);
 useEffect(()=>{
  if(!bannerPaused)return;
  const resume=window.setTimeout(()=>setBannerPaused(false),8000);
  return()=>window.clearTimeout(resume);
 },[bannerPaused]);
 function pauseBannerRotation(){setBannerPaused(true);}
 async function signOut(){await fetch("/api/member/logout",{method:"POST"});router.replace("/member/mobile-app/welcome");}
 if(loading)return <main className="loading"><Church size={38}/><p>Opening Goshen Ministries…</p></main>;
 if(!data)return <main className="loading">Opening secure welcome screen…</main>;
 const name=data.member?.name?.trim()||"Member";const firstName=name.split(/\s+/)[0];const event=data.events?.[0];
 return <main className="app">
  <section className="appHeroSection"><div className="building"><Church size={150}/></div><header><a className="appBrand" href="/member/mobile-app"><span className="crest"><Church size={21}/></span><span><b>GOSHEN</b><small>INTERNATIONAL MINISTRIES · ADENTA</small></span></a><div className="tools"><a href="/member/mobile-app/notifications" aria-label="Notifications" className="bell"><Bell/>{unread>0&&<i/>}</a><button onClick={signOut} aria-label="Sign out"><LogOut/></button></div></header>
   <div className="memberGreeting"><span className="avatar">{firstName.slice(0,1).toUpperCase()}</span><div><small>GOOD MORNING,</small><h1>{firstName}</h1><p>Welcome to your church family</p></div></div>
  </section>
  <section className="content"><div className="grid">{shortcuts.map(({title,Icon,href,more})=>more?<button key={title} type="button" className={`tile moreTile ${showMore?"expanded":""}`} aria-expanded={showMore} onClick={()=>setShowMore(v=>!v)}><Icon/><b>{showMore?"Less":"More"}</b></button>:<a key={title} href={href} className="tile"><Icon/><b>{title}</b></a>)}</div>{showMore&&<div className="moreGrid">{moreShortcuts.map(({title,Icon,href})=><a key={title} href={href} className="tile"><Icon/><b>{title}</b></a>)}</div>}
   <div className="bannerHeading"><div><small>WHAT'S HAPPENING</small><h2>Featured programmes</h2></div><span>Swipe to explore <ChevronRight size={13}/></span></div>
   <section ref={bannerRailRef} className="bannerRail" aria-label="Featured programme banners" onPointerDown={pauseBannerRotation} onTouchStart={pauseBannerRotation} onWheel={pauseBannerRotation}>
    {homeContent.banners?.length?homeContent.banners.map((banner,i)=><article className="featuredServiceCard imageBanner" key={banner.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={banner.image_url} alt={banner.title}/>
      <div className="bannerShade"/><div className="eventContent"><span className="tag">{i===0?"FEATURED":"UPCOMING"}</span><h2>{banner.title}</h2>{banner.subtitle&&<p>{banner.subtitle}</p>}<a href={banner.button_url||"/member/community#upcoming-events"}>{banner.button_label||"View programme"} <ChevronRight/></a></div>
     </article>):<article className="featuredServiceCard"><div className="sun"/><div className="eventContent"><span className="tag">UPCOMING</span><h2>{event?.title||"Sunday Worship Service"}</h2><p><CalendarDays/>{event?new Date(event.starts_at).toLocaleDateString("en-GH",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"Join us this Sunday"}</p><p><Church/>{event?.venue||"Goshen Ministries · Adenta"}</p><a href="/member/community#upcoming-events">View programme <ChevronRight/></a></div></article>}
   </section>
   <div className="section gallerySection"><div><small>MEMORIES & FELLOWSHIP</small><h2>Church Gallery</h2></div><a href="/member/mobile-app/media">View all</a></div>
   {homeContent.photos?.length?<div className="galleryGrid">{homeContent.photos.slice(0,6).map(photo=><a className="galleryPhoto" href="/media/gallery" key={photo.id}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photo.image_url} alt={photo.alt_text||photo.title||"Church gallery photograph"}/><span>{photo.title||"Church moments"}</span>
   </a>)}</div>:<a className="galleryEmpty" href="/media/gallery"><ImageIcon/><span><b>Church Gallery</b><small>Photos from worship, programmes and fellowship will appear here.</small></span><ChevronRight/></a>}
   <div className="section"><div><small>STAY CONNECTED</small><h2>Church updates</h2></div><a href="/member/community#church-updates">See all</a></div>
   {data.announcements?.length?data.announcements.slice(0,2).map(a=><article className="update" key={a.id}><Megaphone/><div><b>{a.title}</b><p>{a.body}</p></div></article>):<p className="empty">Church announcements will appear here.</p>}
   <div className="section"><div><small>WATCH & LISTEN</small><h2>Latest sermons</h2></div><a href="/member/mobile-app/media">See all</a></div>
   {data.episodes?.length?data.episodes.slice(0,2).map(e=><a className="sermon" href="/member/mobile-app/media" key={e.id}><span><PlayCircle/></span><div><b>{e.title}</b><small>{e.speaker||"Goshen Ministries"}</small></div><ChevronRight/></a>):<a className="sermon" href="/member/mobile-app/media"><span><PlayCircle/></span><div><b>Sermons & Media</b><small>Watch and listen to teachings</small></div><ChevronRight/></a>}
  </section><nav className="nav"><a className="active" href="/member/mobile-app"><Church/><small>Home</small></a><a href="/member/mobile-app/media"><Video/><small>Media</small></a><a href="/member/community"><HandHeart/><small>Giving</small></a><a href="/member/community#upcoming-events"><CalendarDays/><small>Events</small></a><a href="/member/profile"><UserRound/><small>Profile</small></a></nav>
  <style jsx>{`
   .app{--purple:#620a98;--deep:#290541;min-height:100svh;background:#fbf9fc;color:#21152a;padding-bottom:84px;font-family:Arial,sans-serif}.appHeroSection{position:relative;overflow:hidden;padding:0 18px 32px;color:white;background:linear-gradient(125deg,#27043e 0%,#5e0b91 58%,#9d48c5 100%)}.appHeroSection:after{content:"";position:absolute;right:-20%;bottom:-95px;width:90%;height:200px;border-radius:50%;background:radial-gradient(ellipse,#e5b6ff55,transparent 68%)}.building{position:absolute;right:-18px;top:22px;opacity:.16;transform:rotate(-9deg) scale(1.2);color:#e8c9ff}.appHeroSection:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 78% 25%,#d7a0f055,transparent 34%),linear-gradient(180deg,transparent 55%,#25033d55);pointer-events:none}header{height:76px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1}.appBrand{display:flex;align-items:center;gap:9px;color:white;text-decoration:none}.crest{width:38px;height:38px;border:1px solid #e4c27a;border-radius:50%;display:grid;place-items:center;color:#f1d58e}.appBrand b,.appBrand small{display:block}.appBrand b{font-size:14px;letter-spacing:2px}.appBrand small{font-size:7px;letter-spacing:1px;margin-top:4px;color:#eadcf4}.tools{display:flex;gap:8px}.tools a,.tools button{position:relative;border:1px solid #ffffff55;background:#ffffff16;color:#fff;border-radius:50%;width:36px;height:36px;display:grid;place-items:center}.tools svg{width:19px}.tools i{position:absolute;right:5px;top:4px;width:7px;height:7px;background:#f2b54b;border-radius:50%}.tools button{cursor:pointer}.memberGreeting{position:relative;z-index:1;display:flex;align-items:center;gap:13px;padding:34px 0 8px}.avatar{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(140deg,#f4d69a,#b77d42);border:2px solid #fff9;color:#43115f;font-weight:800;font-size:23px}.memberGreeting small{font-size:10px;letter-spacing:1.5px;color:#e7c9f5}.memberGreeting h1{font-size:25px;margin:4px 0}.memberGreeting p{font-size:11px;color:#eadcf1;margin:0}
   .content{max-width:720px;margin:-12px auto 0;position:relative;z-index:2;padding:0 13px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px;background:#fff;border-radius:22px;box-shadow:0 10px 34px #32104417}.tile{min-height:112px;border-radius:15px;background:#fdfbfe;border:1px solid #f0eaf4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:10px 4px;text-decoration:none;color:#650c9a;text-align:center}.tile svg{width:27px;height:27px;stroke-width:2.8}.tile b{font-size:11px;line-height:1.2;color:#25172d}.moreTile{font:inherit;cursor:pointer}.moreTile.expanded{background:#f1e5f8}.moreGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px;padding:10px;background:#fff;border-radius:18px;box-shadow:0 8px 24px #32104412}.moreGrid .tile{min-height:88px}
   .bannerHeading{display:flex;align-items:end;justify-content:space-between;margin:20px 3px 10px}.bannerHeading small{font-size:8px;letter-spacing:1.5px;color:#9a7aaa;font-weight:800}.bannerHeading h2{font:700 19px Georgia,serif;color:#321244;margin:4px 0 0}.bannerHeading>span{display:flex;align-items:center;gap:3px;font-size:9px;color:#8b7892}.bannerRail{display:flex;gap:11px;overflow-x:auto;scroll-behavior:smooth;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;padding:0 1px 8px;scrollbar-width:none}.bannerRail::-webkit-scrollbar{display:none}.featuredServiceCard{flex:0 0 100%;scroll-snap-align:center;position:relative;overflow:hidden;min-height:205px;margin-top:17px;border-radius:17px;background:linear-gradient(110deg,#26033d,#6b0b9f 65%,#a64dc7);color:white}.imageBanner img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.bannerShade{position:absolute;inset:0;background:linear-gradient(90deg,#200332e8 0%,#390653a8 55%,#27043d20 100%)}.imageBanner .eventContent{z-index:1;max-width:82%}.imageBanner .eventContent p{font-size:11px;line-height:1.4}.featuredServiceCard:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 76% 35%,#ffcb8c99,transparent 20%),linear-gradient(0deg,#1b022d99,transparent 75%)}.sun{position:absolute;right:12%;top:20%;width:58px;height:58px;border-radius:50%;background:#ffdf9b88;filter:blur(15px)}.eventContent{position:absolute;inset:15px 18px;display:flex;flex-direction:column;align-items:flex-start}.tag{font-size:9px;font-weight:800;background:#8b20ba;padding:5px 9px;border-radius:15px}.featuredServiceCard h2{font:700 24px/1.1 Georgia,serif;margin:11px 0}.featuredServiceCard p{display:flex;align-items:center;gap:7px;font-size:11px;margin:4px 0;color:#f1e7f6}.featuredServiceCard p svg{width:15px}.featuredServiceCard a{display:inline-flex;align-items:center;gap:4px;margin-top:8px;background:#780cb0;border-radius:20px;padding:9px 13px;color:white;text-decoration:none;font-size:10px;font-weight:700}.featuredServiceCard a svg{width:14px}
   .gallerySection{margin-top:22px}.galleryGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.galleryPhoto{position:relative;display:block;height:125px;overflow:hidden;border-radius:12px;background:#eee5f3}.galleryPhoto img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}.galleryPhoto span{position:absolute;left:0;right:0;bottom:0;padding:20px 9px 8px;color:#fff;font-size:10px;font-weight:700;background:linear-gradient(transparent,#1d082bc9)}.galleryEmpty{display:flex;align-items:center;gap:12px;padding:16px;background:#fff;border:1px solid #eee7f2;border-radius:12px;color:#650c9a;text-decoration:none}.galleryEmpty>span{display:grid;gap:4px;flex:1}.galleryEmpty b{font-size:12px;color:#291735}.galleryEmpty small{font-size:10px;color:#817586;line-height:1.4}.galleryEmpty>svg:last-child{width:17px}.section{display:flex;justify-content:space-between;align-items:end;margin:24px 3px 11px}.section small{font-size:8px;letter-spacing:1.5px;color:#9a7aaa;font-weight:800}.section h2{font:700 21px Georgia,serif;color:#321244;margin:4px 0 0}.section>a{font-size:10px;color:#6b1497;text-decoration:none;font-weight:700}.update,.sermon{display:flex;gap:11px;align-items:center;background:white;border:1px solid #eee7f2;border-radius:12px;padding:12px;margin-bottom:8px;color:#5b137e;text-decoration:none}.update>div,.sermon>div{min-width:0;flex:1}.update b,.sermon b{font-size:12px;color:#291735}.update p{font-size:10px;line-height:1.45;color:#817586;margin:5px 0 0}.empty{font-size:11px;color:#897d8d}.sermon>span{width:46px;height:42px;border-radius:9px;background:linear-gradient(130deg,#31064c,#9039b9);display:grid;place-items:center;color:#fff}.sermon small{display:block;font-size:10px;color:#85778a;margin-top:5px}.sermon>svg{width:17px}
   .nav{position:fixed;z-index:10;bottom:0;left:0;right:0;height:66px;padding:7px 4px max(7px,env(safe-area-inset-bottom));display:flex;justify-content:space-around;background:#ffffffed;border-top:1px solid #eee5f1;backdrop-filter:blur(14px)}.nav a{min-width:50px;display:grid;align-content:center;justify-items:center;gap:4px;color:#716579;text-decoration:none}.nav a.active{background:#650c9a;color:white;border-radius:14px;padding:3px 12px}.nav svg{width:20px;height:20px}.nav small{font-size:9px;font-weight:700}
   .loading{min-height:100svh;display:grid;place-content:center;justify-items:center;color:#5d0b8e;background:#fbf9fc}
   @media(min-width:700px){.app{max-width:480px;margin:20px auto;min-height:calc(100svh - 40px);border:1px solid #e8dfea;border-radius:25px;overflow:hidden;box-shadow:0 20px 70px #28103320}.nav{left:50%;right:auto;transform:translateX(-50%);width:480px;border-radius:0 0 25px 25px}}
  `}</style></main>;
}
