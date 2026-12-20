"use client";

import Link from "next/link";
import { Church, Dove, ArrowRight } from "lucide-react";

export default function GoshenWelcomePage() {
  return <main className="welcome">
    <div className="art"><div className="skyline"><Church size={100}/></div><div className="brand">
      <div className="logo"><Church size={48}/><span className="halo"/></div>
      <h1>GOSHEN</h1><p>INTERNATIONAL MINISTRIES – ADENTA</p><b>MEMBER APP</b>
    </div><p className="motto">Worship&nbsp; · &nbsp;Fellowship&nbsp; · &nbsp;Service&nbsp; · &nbsp;Impact</p></div>
    <section className="actions">
      <Link className="primary" href="/member/login?next=/member/mobile-app">Sign In <ArrowRight size={18}/></Link>
      <Link className="secondary" href="/member/login?mode=register&next=/member/mobile-app">Create Account</Link>
      <Link className="guest" href="/">Continue as Guest</Link>
    </section>
    <style jsx>{`
      .welcome{min-height:100svh;display:flex;flex-direction:column;background:#fff;color:#24122f;font-family:Arial,sans-serif}
      .art{position:relative;min-height:64svh;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;color:#fff;text-align:center;padding:35px 20px 50px;background:radial-gradient(ellipse at 50% 85%,#d58bf0 0,transparent 35%),linear-gradient(155deg,#26043d 0%,#5c0a91 56%,#a84acb 100%)}
      .art:before,.art:after{content:"";position:absolute;bottom:-35px;width:70%;height:180px;border:1px solid #ffffff24;background:linear-gradient(160deg,#ffffff12,#1a032d88);transform:skewY(-13deg);pointer-events:none}
      .art:before{left:-18%;border-radius:10px 60px 0 0}.art:after{right:-20%;height:225px;transform:skewY(13deg);border-radius:50px 10px 0 0}
      .skyline{position:absolute;inset:12% 0 auto;opacity:.09;display:grid;place-items:center}.brand{position:relative;z-index:1}.logo{position:relative;width:92px;height:92px;margin:0 auto 18px;border:3px solid #e4bf74;border-bottom-color:transparent;border-radius:50%;display:grid;place-items:center;color:#fff}.halo{position:absolute;inset:9px;border:1px solid #fff8;border-radius:50%}
      h1{font-size:clamp(40px,11vw,60px);font-weight:400;letter-spacing:8px;margin:0}.brand p{font-size:clamp(13px,3.5vw,18px);letter-spacing:3px;line-height:1.5;margin:3px 0 24px}.brand b{display:block;font-size:19px;margin-top:28px}.motto{position:absolute;z-index:1;bottom:22px;margin:0;font-size:12px;color:#fff}
      .actions{display:grid;gap:13px;width:min(100% - 48px,430px);margin:auto auto 30px;padding-top:24px}.actions a{height:56px;border-radius:32px;display:flex;align-items:center;justify-content:center;gap:12px;text-decoration:none;font-weight:700;font-size:16px}.primary{background:#6909a1;color:white;box-shadow:0 8px 22px #5a07852a}.secondary{border:1.5px solid #4a087e;color:#261433;background:#fff}.guest{color:#49365a;font-size:14px!important;height:44px!important}
      @media(min-width:700px){.welcome{max-width:480px;min-height:850px;margin:20px auto;border-radius:28px;overflow:hidden;box-shadow:0 20px 70px #210d3022}.art{min-height:590px}}
    `}</style>
  </main>;
}
