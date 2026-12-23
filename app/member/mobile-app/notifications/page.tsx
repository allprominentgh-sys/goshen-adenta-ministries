"use client";

import { useCallback,useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft,Bell,CheckCheck,CalendarDays,Radio,Headphones,Info,Check,RefreshCw,Church } from "lucide-react";

type Notice={id:string;notification_type:string;title:string;message:string;link:string;created_at:string;read_at:string|null};
const icons:Record<string,typeof Bell>={programme:CalendarDays,podcast:Headphones,radio:Radio};
export default function MemberAppNotifications(){
 const router=useRouter();
 const [items,setItems]=useState<Notice[]>([]);
 const [unread,setUnread]=useState(0);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState<string|null>(null);
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  setError("");
  try{
   const r=await fetch("/api/member/notifications",{cache:"no-store"});
   const d=await r.json();
   if(r.status===401){router.replace("/member/mobile-app/welcome");return;}
   if(!r.ok)throw new Error(d.error||"Could not load notifications.");
   setItems(d.notifications||[]);setUnread(d.unread||0);
  }catch(e){setError(e instanceof Error?e.message:"Could not load notifications.");}
  finally{setLoading(false);}
 },[router]);
 useEffect(()=>{load();},[load]);
 async function markRead(id?:string){
  setBusy(id||"all");setError("");
  try{
   const r=await fetch("/api/member/notifications",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(id?{id}:{all:true})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not update notification.");
   await load();
  }catch(e){setError(e instanceof Error?e.message:"Could not update notification.");}
  finally{setBusy(null);}
 }
 function openNotice(n:Notice){
  if(!n.read_at)void markRead(n.id);
  const target=n.link||"/member/mobile-app";
  if(target.startsWith("/"))router.push(target);
  else router.push("/member/mobile-app");
 }
 return <main className="notifications">
  <header><button className="back" onClick={()=>router.push("/member/mobile-app")} aria-label="Back to home"><ArrowLeft/></button><div className="heading"><span>GOSHEN MINISTRIES · ADENTA</span><h1>Notifications {unread>0&&<i>{unread}</i>}</h1></div><button className="refresh" onClick={load} aria-label="Refresh"><RefreshCw/></button></header>
  <section className="toolbar"><div><b>Your updates</b><small>{items.length} recent notifications</small></div>{unread>0&&<button onClick={()=>markRead()} disabled={busy!==null}><CheckCheck size={16}/> Mark all read</button>}</section>
  {error&&<p className="error">{error}</p>}
  {loading?<div className="state"><RefreshCw className="spin"/> Loading your notifications…</div>:items.length===0?<div className="empty"><span><Bell size={30}/></span><h2>You’re all caught up</h2><p>New church programmes, podcast episodes and radio updates will appear here.</p><button onClick={load}>Refresh notifications</button></div>:
   <section className="list">{items.map(n=>{const Icon=icons[n.notification_type]||Info;return <article key={n.id} className={n.read_at?"notice read":"notice unread"}><button className="noticeMain" onClick={()=>openNotice(n)}><span className="noticeIcon"><Icon/></span><span className="noticeText"><b>{n.title}</b><span>{n.message}</span><small>{new Date(n.created_at).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"})}</small></span>{!n.read_at&&<i className="dot"/>}</button>{!n.read_at&&<button className="mark" onClick={()=>markRead(n.id)} disabled={busy!==null} aria-label="Mark as read"><Check size={16}/></button>}</article>})}</section>}
  <nav><a href="/member/mobile-app"><Church/><small>Home</small></a><a href="/member/mobile-app/notifications" className="active"><Bell/><small>Alerts</small></a><a href="/member/mobile-app/media"><Headphones/><small>Media</small></a><a href="/member/profile"><Info/><small>Profile</small></a></nav>
  <style jsx>{`
   .notifications{min-height:100svh;background:#faf7fc;color:#281637;padding:0 14px 90px;font-family:Arial,sans-serif;max-width:720px;margin:auto}header{display:flex;align-items:center;gap:13px;padding:20px 2px 22px;background:linear-gradient(120deg,#2b0643,#6b129d);color:#fff;margin:0 -14px;padding-left:16px;padding-right:16px}.back,.refresh{border:1px solid #ffffff55;background:#ffffff16;color:#fff;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;flex-shrink:0}.back svg,.refresh svg{width:19px}.heading{flex:1}.heading span{font-size:8px;letter-spacing:1.5px;color:#e7d5f1}.heading h1{font:700 23px Georgia,serif;margin:5px 0 0}.heading i{font:700 11px Arial;background:#f2c778;color:#4b176c;border-radius:20px;padding:3px 7px;vertical-align:middle}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:20px 2px 13px}.toolbar b,.toolbar small{display:block}.toolbar b{font:700 19px Georgia,serif}.toolbar small{font-size:10px;color:#897b91;margin-top:4px}.toolbar button,.empty button{display:flex;align-items:center;gap:6px;border:0;border-radius:20px;background:#650c98;color:#fff;padding:10px 12px;font-size:10px;font-weight:700}.toolbar button:disabled{opacity:.6}.list{background:white;border:1px solid #eee6f1;border-radius:15px;overflow:hidden}.notice{display:flex;align-items:center;gap:4px;padding:13px;border-bottom:1px solid #f0eaf3}.notice:last-child{border-bottom:0}.notice.unread{background:#fcf8ff}.noticeMain{display:flex;align-items:flex-start;gap:11px;flex:1;min-width:0;text-align:left;border:0;background:transparent;padding:0;color:inherit}.noticeIcon{width:39px;height:39px;border-radius:12px;background:#f0e4f7;color:#67109a;display:grid;place-items:center;flex-shrink:0}.noticeIcon svg{width:19px}.noticeText{display:grid;gap:5px;min-width:0}.noticeText b{font-size:12px;color:#2b1738}.noticeText>span{font-size:11px;line-height:1.45;color:#74677c}.noticeText small{font-size:9px;color:#9a8da0}.dot{width:8px;height:8px;background:#7b18a7;border-radius:50%;margin:6px 3px 0}.mark{width:30px;height:30px;border:1px solid #eee3f3;border-radius:50%;background:#fff;color:#6c1598;display:grid;place-items:center;flex-shrink:0}.empty,.state{margin:28px 0;background:white;border:1px solid #eee6f1;border-radius:16px;padding:35px 20px;text-align:center;color:#7b6c83}.empty>span{width:60px;height:60px;margin:auto;border-radius:50%;display:grid;place-items:center;background:#f1e5f8;color:#6b139a}.empty h2{font:700 20px Georgia,serif;color:#321a42;margin:15px 0 8px}.empty p{font-size:12px;line-height:1.6;max-width:300px;margin:0 auto 18px}.empty button{margin:auto}.state{display:flex;align-items:center;justify-content:center;gap:10px;font-size:12px}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.error{background:#fff0ef;color:#a43c35;border-radius:9px;padding:10px;font-size:12px}nav{position:fixed;z-index:10;bottom:0;left:0;right:0;height:65px;padding:7px 5px max(7px,env(safe-area-inset-bottom));display:flex;justify-content:space-around;background:#ffffffed;border-top:1px solid #eee5f1;backdrop-filter:blur(14px)}nav a{min-width:55px;display:grid;align-content:center;justify-items:center;gap:4px;color:#776982;text-decoration:none}nav a.active{background:#650c98;color:#fff;border-radius:13px;padding:3px 12px}nav svg{width:19px;height:19px}nav small{font-size:9px;font-weight:700}@media(min-width:700px){nav{left:50%;right:auto;transform:translateX(-50%);width:480px;border-radius:0 0 20px 20px}}

   .notice{animation:noticeEnter .38s ease both;transition:background .2s ease,transform .2s ease}
   .notice:nth-child(2){animation-delay:.04s}.notice:nth-child(3){animation-delay:.08s}.notice:nth-child(4){animation-delay:.12s}.notice:nth-child(5){animation-delay:.16s}
   .noticeMain:active{transform:scale(.99)}
   .mark,.toolbar button,.refresh,.back,.empty button{transition:transform .2s ease,opacity .2s ease,box-shadow .2s ease}
   .mark:active,.toolbar button:active,.refresh:active,.back:active,.empty button:active{transform:scale(.95)}
   .notice.unread .dot{animation:noticePulse 1.8s ease-in-out infinite}
   .empty{animation:noticeEnter .4s ease both}
   @keyframes noticeEnter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
   @keyframes noticePulse{0%,100%{box-shadow:0 0 0 0 #8b35b766}50%{box-shadow:0 0 0 5px #8b35b700}}
   @media(prefers-reduced-motion:reduce){.notice,.empty,.notice.unread .dot{animation:none}.notice,.mark,.toolbar button,.refresh,.back,.empty button{transition:none}}

  `}</style>
 </main>;
}
