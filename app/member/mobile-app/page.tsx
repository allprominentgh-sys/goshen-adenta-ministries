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
 const router=useRouter();const [data,setData]=useState<MemberData|null>(null);const [loading,setLoading]=useState(true);const [unread,setUnread]=useState(0);const [showMore,setShowMore]=useState(false);const [homeContent,setHomeContent]=useState<HomeContent>({});const bannerRailRef=useRef<HTMLElement|null>(null);const [bannerPaused,setBannerPaused]=useState(false);const [activeBanner,setActiveBanner]=useState(0);const [loadedBanners,setLoadedBanners]=useState<Record<string,boolean>>({});const [selectedPhoto,setSelectedPhoto]=useState<number|null>(null);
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
 function syncBannerPosition(){const rail=bannerRailRef.current;if(!rail)return;const step=rail.clientWidth+11;setActiveBanner(Math.max(0,Math.min((homeContent.banners?.length||1)-1,Math.round(rail.scrollLeft/step))));}
 function goToBanner(index:number){const rail=bannerRailRef.current;if(!rail)return;rail.scrollTo({left:index*(rail.clientWidth+11),behavior:"smooth"});setActiveBanner(index);pauseBannerRotation();}
 useEffect(()=>{if(selectedPhoto===null)return;function onKey(e:KeyboardEvent){if(e.key==="Escape")setSelectedPhoto(null);if(e.key==="ArrowRight")setSelectedPhoto(i=>(i===null?0:Math.min((homeContent.photos?.length||1)-1,i+1)));if(e.key==="ArrowLeft")setSelectedPhoto(i=>(i===null?0:Math.max(0,i-1)));}window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey);},[selectedPhoto,homeContent.photos?.length]);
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
   <section ref={bannerRailRef} className="bannerRail" aria-label="Featured programme banners" onPointerDown={pauseBannerRotation} onTouchStart={pauseBannerRotation} onWheel={pauseBannerRotation} onScroll={syncBannerPosition}>
    {homeContent.banners?.length?homeContent.banners.map((banner,i)=><article className={`featuredServiceCard imageBanner ${loadedBanners[String(banner.id)]?"imageReady":""}`} key={banner.id}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="bannerImageSkeleton" aria-hidden="true"/><img src={banner.image_url} alt={banner.title} loading={i===0?"eager":"lazy"} decoding="async" fetchPriority={i===0?"high":"auto"} onLoad={()=>setLoadedBanners(v=>({...v,[String(banner.id)]:true}))} onError={()=>setLoadedBanners(v=>({...v,[String(banner.id)]:true}))}/>
      <div className="bannerShade"/><div className="eventContent"><span className="tag">{i===0?"FEATURED":"UPCOMING"}</span><h2>{banner.title}</h2>{banner.subtitle&&<p>{banner.subtitle}</p>}<a href={banner.button_url||"/member/community#upcoming-events"}>{banner.button_label||"View programme"} <ChevronRight/></a></div>
     </article>):<article className="featuredServiceCard"><div className="sun"/><div className="eventContent"><span className="tag">UPCOMING</span><h2>{event?.title||"Sunday Worship Service"}</h2><p><CalendarDays/>{event?new Date(event.starts_at).toLocaleDateString("en-GH",{weekday:"short",day:"numeric",month:"short",year:"numeric"}):"Join us this Sunday"}</p><p><Church/>{event?.venue||"Goshen Ministries · Adenta"}</p><a href="/member/community#upcoming-events">View programme <ChevronRight/></a></div></article>}
   </section>
   {(homeContent.banners?.length||0)>1&&<div className="bannerDots" role="group" aria-label="Choose programme banner">{homeContent.banners!.map((banner,index)=><button key={banner.id} type="button" aria-label={`Show banner ${index+1}`} aria-current={activeBanner===index?"true":undefined} className={activeBanner===index?"active":""} onClick={()=>goToBanner(index)}/>)}</div>}
   <div className="section gallerySection"><div><small>MEMORIES & FELLOWSHIP</small><h2>Church Gallery</h2></div><a href="/member/mobile-app/media">View all</a></div>
   {homeContent.photos?.length?<div className="galleryGrid">{homeContent.photos.slice(0,6).map((photo,index)=><button type="button" className="galleryPhoto" onClick={()=>setSelectedPhoto(index)} key={photo.id} aria-label={`View ${photo.title||"church photograph"}`}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={photo.image_url} alt={photo.alt_text||photo.title||"Church gallery photograph"}/><span>{photo.title||"Church moments"}</span>
   </button>)}</div>:<a className="galleryEmpty" href="/member/mobile-app/media"><ImageIcon/><span><b>Church Gallery</b><small>Photos from worship, programmes and fellowship will appear here.</small></span><ChevronRight/></a>}
   {selectedPhoto!==null&&homeContent.photos?.[selectedPhoto]&&<div className="galleryViewer" role="dialog" aria-modal="true" aria-label="Church gallery photograph" onTouchStart={e=>{(e.currentTarget as HTMLDivElement).dataset.touchX=String(e.touches[0].clientX);}} onTouchEnd={e=>{const startX=Number((e.currentTarget as HTMLDivElement).dataset.touchX||0);const delta=e.changedTouches[0].clientX-startX;if(Math.abs(delta)>55)setSelectedPhoto(i=>i===null?0:Math.max(0,Math.min((homeContent.photos?.length||1)-1,i+(delta<0?1:-1))));}}>
    <button className="viewerClose" onClick={()=>setSelectedPhoto(null)} aria-label="Close gallery">×</button>
    <button className="viewerPrev" onClick={()=>setSelectedPhoto(i=>Math.max(0,(i||0)-1))} disabled={selectedPhoto===0} aria-label="Previous photograph">‹</button>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={homeContent.photos[selectedPhoto].image_url} alt={homeContent.photos[selectedPhoto].alt_text||homeContent.photos[selectedPhoto].title||"Church photograph"}/>
    <button className="viewerNext" onClick={()=>setSelectedPhoto(i=>Math.min((homeContent.photos?.length||1)-1,(i||0)+1))} disabled={selectedPhoto===homeContent.photos.length-1} aria-label="Next photograph">›</button>
    <div className="viewerCaption"><b>{homeContent.photos[selectedPhoto].title||"Church moments"}</b>{homeContent.photos[selectedPhoto].caption&&<p>{homeContent.photos[selectedPhoto].caption}</p>}<small>{selectedPhoto+1} of {homeContent.photos.length} · Swipe to browse</small></div>
   </div>}
   <div className="section"><div><small>STAY CONNECTED</small><h2>Church updates</h2></div><a href="/member/community#church-updates">See all</a></div>
   {data.announcements?.length?data.announcements.slice(0,2).map(a=><article className="update" key={a.id}><Megaphone/><div><b>{a.title}</b><p>{a.body}</p></div></article>):<p className="empty">Church announcements will appear here.</p>}
   <div className="section"><div><small>WATCH & LISTEN</small><h2>Latest sermons</h2></div><a href="/member/mobile-app/media">See all</a></div>
   {data.episodes?.length?data.episodes.slice(0,2).map(e=><a className="sermon" href="/member/mobile-app/media" key={e.id}><span><PlayCircle/></span><div><b>{e.title}</b><small>{e.speaker||"Goshen Ministries"}</small></div><ChevronRight/></a>):<a className="sermon" href="/member/mobile-app/media"><span><PlayCircle/></span><div><b>Sermons & Media</b><small>Watch and listen to teachings</small></div><ChevronRight/></a>}
  </section><nav className="nav"><a className="active" href="/member/mobile-app"><Church/><small>Home</small></a><a href="/member/mobile-app/media"><Video/><small>Media</small></a><a href="/member/community"><HandHeart/><small>Giving</small></a><a href="/member/community#upcoming-events"><CalendarDays/><small>Events</small></a><a href="/member/profile"><UserRound/><small>Profile</small></a></nav>
  <style jsx>{`
   .app{--purple:#620a98;--deep:#290541;min-height:100svh;background:#fbf9fc;color:#21152a;padding-bottom:84px;font-family:Arial,sans-serif}.appHeroSection{position:relative;overflow:hidden;padding:0 18px 32px;color:white;background:linear-gradient(125deg,#27043e 0%,#5e0b91 58%,#9d48c5 100%)}.appHeroSection:after{content:"";position:absolute;right:-20%;bottom:-95px;width:90%;height:200px;border-radius:50%;background:radial-gradient(ellipse,#e5b6ff55,transparent 68%)}.building{position:absolute;right:-18px;top:22px;opacity:.16;transform:rotate(-9deg) scale(1.2);color:#e8c9ff}.appHeroSection:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 78% 25%,#d7a0f055,transparent 34%),linear-gradient(180deg,transparent 55%,#25033d55);pointer-events:none}header{height:76px;display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1}.appBrand{display:flex;align-items:center;gap:9px;color:white;text-decoration:none}.crest{width:38px;height:38px;border:1px solid #e4c27a;border-radius:50%;display:grid;place-items:center;color:#f1d58e}.appBrand b,.appBrand small{display:block}.appBrand b{font-size:14px;letter-spacing:2px}.appBrand small{font-size:7px;letter-spacing:1px;margin-top:4px;color:#eadcf4}.tools{display:flex;gap:8px}.tools a,.tools button{position:relative;border:1px solid #ffffff55;background:#ffffff16;color:#fff;border-radius:50%;width:36px;height:36px;display:grid;place-items:center}.tools svg{width:19px}.tools i{position:absolute;right:5px;top:4px;width:7px;height:7px;background:#f2b54b;border-radius:50%}.tools button{cursor:pointer}.memberGreeting{position:relative;z-index:1;display:flex;align-items:center;gap:13px;padding:34px 0 8px}.avatar{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(140deg,#f4d69a,#b77d42);border:2px solid #fff9;color:#43115f;font-weight:800;font-size:23px}.memberGreeting small{font-size:10px;letter-spacing:1.5px;color:#e7c9f5}.memberGreeting h1{font-size:25px;margin:4px 0}.memberGreeting p{font-size:11px;color:#eadcf1;margin:0}
   .content{max-width:720px;margin:-12px auto 0;position:relative;z-index:2;padding:0 13px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;padding:10px;background:linear-gradient(145deg,#ffffffd9,#f8efffc9);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid #ffffffc9;border-radius:22px;box-shadow:0 12px 34px #32104418,inset 0 1px #ffffff}.tile{min-height:112px;border-radius:15px;background:linear-gradient(145deg,#ffffffd9,#f8f3fbad);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid #ffffffd9;box-shadow:0 5px 16px #3210440b,inset 0 1px #fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;padding:10px 4px;text-decoration:none;color:#650c9a;text-align:center}.tile svg{width:27px;height:27px;stroke-width:2.8}.tile b{font-size:11px;line-height:1.2;color:#25172d}.moreTile{font:inherit;cursor:pointer}.moreTile.expanded{background:#f1e5f8}.moreGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px;padding:10px;background:#ffffffc9;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid #fff;border-radius:18px;box-shadow:0 8px 24px #32104412}.moreGrid .tile{min-height:88px}
   .bannerHeading{display:flex;align-items:end;justify-content:space-between;margin:20px 3px 10px}.bannerHeading small{font-size:8px;letter-spacing:1.5px;color:#9a7aaa;font-weight:800}.bannerHeading h2{font:700 19px Georgia,serif;color:#321244;margin:4px 0 0}.bannerHeading>span{display:flex;align-items:center;gap:3px;font-size:9px;color:#8b7892}.bannerRail{display:flex;gap:11px;overflow-x:auto;scroll-behavior:smooth;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;padding:0 1px 8px;scrollbar-width:none}.bannerRail::-webkit-scrollbar{display:none}.bannerDots{display:flex;justify-content:center;align-items:center;gap:7px;padding:2px 0 3px}.bannerDots button{width:7px;height:7px;padding:0;border:0;border-radius:20px;background:#d8c4e2;cursor:pointer;transition:width .2s,background .2s}.bannerDots button.active{width:22px;background:#6b1497}.featuredServiceCard{flex:0 0 100%;scroll-snap-align:center;position:relative;overflow:hidden;min-height:205px;margin-top:17px;border-radius:17px;background:linear-gradient(110deg,#26033d,#6b0b9f 65%,#a64dc7);color:white}.imageBanner img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transform:scale(1.025);transition:opacity .55s ease,transform .8s ease}.imageBanner.imageReady img{opacity:1;transform:scale(1)}.bannerImageSkeleton{position:absolute;inset:0;background:linear-gradient(110deg,#321044 8%,#5a2672 18%,#321044 33%);background-size:200% 100%;animation:bannerShimmer 1.5s linear infinite}.imageReady .bannerImageSkeleton{animation:none;opacity:0;transition:opacity .4s}.imageBanner:not(.imageReady) .bannerShade{background:linear-gradient(90deg,#200332ed,#390653cc)}@keyframes bannerShimmer{to{background-position-x:-200%}}@media(prefers-reduced-motion:reduce){.bannerImageSkeleton{animation:none}.imageBanner img{transition:none}}.bannerShade{position:absolute;inset:0;background:linear-gradient(90deg,#200332e8 0%,#390653a8 55%,#27043d20 100%)}.imageBanner .eventContent{z-index:1;max-width:82%}.imageBanner .eventContent p{font-size:11px;line-height:1.4}.featuredServiceCard:before{content:"";position:absolute;inset:0;background:radial-gradient(circle at 76% 35%,#ffcb8c99,transparent 20%),linear-gradient(0deg,#1b022d99,transparent 75%)}.sun{position:absolute;right:12%;top:20%;width:58px;height:58px;border-radius:50%;background:#ffdf9b88;filter:blur(15px)}.eventContent{position:absolute;inset:15px 18px;display:flex;flex-direction:column;align-items:flex-start}.tag{font-size:9px;font-weight:800;background:#8b20ba;padding:5px 9px;border-radius:15px}.featuredServiceCard h2{font:700 24px/1.1 Georgia,serif;margin:11px 0}.featuredServiceCard p{display:flex;align-items:center;gap:7px;font-size:11px;margin:4px 0;color:#f1e7f6}.featuredServiceCard p svg{width:15px}.featuredServiceCard a{display:inline-flex;align-items:center;gap:4px;margin-top:8px;background:#780cb0;border-radius:20px;padding:9px 13px;color:white;text-decoration:none;font-size:10px;font-weight:700}.featuredServiceCard a svg{width:14px}
   .gallerySection{margin-top:22px}.galleryGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.galleryPhoto{position:relative;display:block;width:100%;height:125px;overflow:hidden;border:1px solid #ffffffb8;padding:0;border-radius:14px;background:#eee5f3;cursor:pointer;text-align:left;box-shadow:0 8px 20px #29173518}.galleryPhoto img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .25s}.galleryPhoto span{position:absolute;left:0;right:0;bottom:0;padding:20px 9px 8px;color:#fff;font-size:10px;font-weight:700;background:linear-gradient(transparent,#1d082bc9)}.galleryViewer{position:fixed;z-index:50;inset:0;background:#100817ed;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);display:flex;align-items:center;justify-content:center;padding:55px 12px 125px;color:#fff}.galleryViewer>img{max-width:100%;max-height:100%;object-fit:contain;border-radius:8px}.viewerClose,.viewerPrev,.viewerNext{position:absolute;border:0;background:#ffffff20;color:#fff;border-radius:50%;width:42px;height:42px;font-size:30px;display:grid;place-items:center;cursor:pointer}.viewerClose{top:18px;right:18px}.viewerPrev{left:12px;top:50%}.viewerNext{right:12px;top:50%}.viewerPrev:disabled,.viewerNext:disabled{opacity:.25}.viewerCaption{position:absolute;bottom:25px;left:20px;right:20px;text-align:center}.viewerCaption b{font-size:15px}.viewerCaption p{font-size:12px;color:#e5d9ec;margin:6px 0}.viewerCaption small{font-size:10px;color:#c9b6d4}.galleryEmpty{display:flex;align-items:center;gap:12px;padding:16px;background:#ffffffc9;backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid #fff;border-radius:14px;color:#650c9a;text-decoration:none}.galleryEmpty>span{display:grid;gap:4px;flex:1}.galleryEmpty b{font-size:12px;color:#291735}.galleryEmpty small{font-size:10px;color:#817586;line-height:1.4}.galleryEmpty>svg:last-child{width:17px}.section{display:flex;justify-content:space-between;align-items:end;margin:24px 3px 11px}.section small{font-size:8px;letter-spacing:1.5px;color:#9a7aaa;font-weight:800}.section h2{font:700 21px Georgia,serif;color:#321244;margin:4px 0 0}.section>a{font-size:10px;color:#6b1497;text-decoration:none;font-weight:700}.update,.sermon{display:flex;gap:11px;align-items:center;background:linear-gradient(145deg,#ffffffdf,#fbf7fce0);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border:1px solid #ffffff;border-radius:14px;padding:12px;margin-bottom:8px;color:#5b137e;text-decoration:none;box-shadow:0 7px 20px #3210440c,inset 0 1px #fff}.update>div,.sermon>div{min-width:0;flex:1}.update b,.sermon b{font-size:12px;color:#291735}.update p{font-size:10px;line-height:1.45;color:#817586;margin:5px 0 0}.empty{font-size:11px;color:#897d8d}.sermon>span{width:46px;height:42px;border-radius:9px;background:linear-gradient(130deg,#31064c,#9039b9);display:grid;place-items:center;color:#fff}.sermon small{display:block;font-size:10px;color:#85778a;margin-top:5px}.sermon>svg{width:17px}
   .nav{position:fixed;z-index:10;bottom:0;left:0;right:0;height:66px;padding:7px 4px max(7px,env(safe-area-inset-bottom));display:flex;justify-content:space-around;background:linear-gradient(120deg,#ffffffd9,#f8efffe8);border-top:1px solid #ffffff;backdrop-filter:blur(24px) saturate(170%);-webkit-backdrop-filter:blur(24px) saturate(170%);box-shadow:0 -8px 30px #32104412}.nav a{min-width:50px;display:grid;align-content:center;justify-items:center;gap:4px;color:#716579;text-decoration:none}.nav a.active{background:#650c9a;color:white;border-radius:14px;padding:3px 12px}.nav svg{width:20px;height:20px}.nav small{font-size:9px;font-weight:700}
   .loading{min-height:100svh;display:grid;place-content:center;justify-items:center;color:#5d0b8e;background:#fbf9fc}
   @media(min-width:700px){.app{max-width:480px;margin:20px auto;min-height:calc(100svh - 40px);border:1px solid #e8dfea;border-radius:25px;overflow:hidden;box-shadow:0 20px 70px #28103320}.nav{left:50%;right:auto;transform:translateX(-50%);width:480px;border-radius:0 0 25px 25px}}

   /* Soft touch feedback and staggered entrance for member app content. */
   .tile,.moreGrid,.featuredServiceCard,.galleryPhoto,.update,.sermon,.radioPanel,.panel,.item,.tabs button,.nav a{transition:transform .24s ease,box-shadow .24s ease,background-color .24s ease,border-color .24s ease,opacity .24s ease}
   .tile:active,.galleryPhoto:active,.tabs button:active,.nav a:active{transform:scale(.97)}
   .tile:hover,.galleryPhoto:hover,.update:hover,.sermon:hover,.radioPanel:hover,.panel:hover{transform:translateY(-3px);box-shadow:0 12px 28px #32104418}
   .featuredServiceCard{animation:memberCardEnter .5s ease both}
   .galleryPhoto{animation:memberCardEnter .45s ease both}
   .galleryPhoto:nth-child(2n){animation-delay:.05s}.galleryPhoto:nth-child(3n){animation-delay:.1s}
   .section,.bannerHeading{animation:memberCardEnter .45s ease both}
   .galleryViewer{animation:viewerFadeIn .22s ease both}
   .galleryViewer>img{animation:viewerImageIn .28s ease both}
   .nav a.active{box-shadow:0 5px 15px #650c9a30}
   @keyframes memberCardEnter{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
   @keyframes viewerFadeIn{from{opacity:0}to{opacity:1}}
   @keyframes viewerImageIn{from{opacity:0;transform:scale(.975)}to{opacity:1;transform:scale(1)}}
   @media(prefers-reduced-motion:reduce){.tile,.galleryPhoto,.featuredServiceCard,.galleryViewer,.galleryViewer>img,.section,.bannerHeading{animation:none;transition:none}}


   .grid .tile{animation:dashboardTileIn .42s cubic-bezier(.2,.7,.2,1) both}
   .grid .tile:nth-child(2){animation-delay:.05s}.grid .tile:nth-child(3){animation-delay:.1s}.grid .tile:nth-child(4){animation-delay:.15s}.grid .tile:nth-child(5){animation-delay:.2s}
   .moreGrid{animation:moreMenuIn .24s ease both;transform-origin:top center}
   .tools .bell{transition:transform .22s ease,background .22s ease}
   .tools .bell:active{transform:scale(.9)}
   .tools .bell i{animation:unreadPulse 1.8s ease-in-out infinite}
   .nav a{transition:transform .2s ease,background .2s ease}
   .nav a:active{transform:scale(.94)}
   @keyframes dashboardTileIn{from{opacity:0;transform:translateY(12px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
   @keyframes moreMenuIn{from{opacity:0;transform:translateY(-7px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
   @keyframes unreadPulse{0%,100%{box-shadow:0 0 0 0 #f2b54b66}50%{box-shadow:0 0 0 5px #f2b54b00}}
   @media(prefers-reduced-motion:reduce){.grid .tile,.moreGrid,.tools .bell,.tools .bell i,.nav a{animation:none;transition:none}}

  `}</style></main>;
}
