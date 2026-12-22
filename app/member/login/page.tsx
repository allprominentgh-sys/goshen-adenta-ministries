"use client";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Church, LogIn, UserRoundPlus, LockKeyhole } from "lucide-react";

export default function MemberLoginPage() {
  const [tab,setTab] = useState<"signin"|"register">("signin");
  const [identifier,setIdentifier] = useState("");
  const [password,setPassword] = useState("");
  const [firstName,setFirstName] = useState("");
  const [lastName,setLastName] = useState("");
  const [email,setEmail] = useState("");
  const [phone,setPhone] = useState("");
  const [repeatPassword,setRepeatPassword] = useState("");
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  useEffect(() => { if (new URLSearchParams(window.location.search).get("mode") === "register") setTab("register"); }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(tab === "signin" ? "/api/member/login" : "/api/member/register", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify(tab === "signin" ? {identifier,password} : {first_name:firstName,last_name:lastName,email,phone,password,repeat_password:repeatPassword})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Please try again.");
      if (tab === "signin") {
        const requested = new URLSearchParams(window.location.search).get("next");
        const safeNext = requested && requested.startsWith("/member/") && !requested.startsWith("//") ? requested : "/member/mobile-app";
        window.location.replace(safeNext);
        return;
      }
      setMessage(data.message || "Registration received."); setTab("signin"); setPassword(""); setRepeatPassword("");
    } catch(err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <main className="memberAuth">
    <header className="memberBrand"><Link className="memberBrandLink" href="/"><span className="brandIcon"><Church size={27}/></span><span><b>GOSHEN MINISTRIES, ADENTA BRANCH</b><small>MEMBER COMMUNITY</small></span></Link></header>
    <section className="memberCard">
      <span className="memberEyebrow">GOSHEN MEMBER PORTAL</span>
      <h1>{tab === "signin" ? <>Welcome back.</> : <>Join our <em>community.</em></>}</h1>
      <p>Sign in with your email address or phone number.</p>
      <div className="memberTabs">
        <button type="button" className={tab==="signin"?"active":""} onClick={()=>{setTab("signin");setError("");setMessage("");}}><LogIn size={18}/> Sign in</button>
        <button type="button" className={tab==="register"?"active":""} onClick={()=>{setTab("register");setError("");setMessage("");}}><UserRoundPlus size={18}/> Register</button>
      </div>
      <form onSubmit={submit} className="memberForm">
        {tab==="register" && <>
          <label>First name<input required value={firstName} onChange={e=>setFirstName(e.target.value)} autoComplete="given-name"/></label>
          <label>Last name<input required value={lastName} onChange={e=>setLastName(e.target.value)} autoComplete="family-name"/></label>
          <label>Email address <span>(optional if phone is provided)</span><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>
          <label>Phone number <span>(optional if email is provided)</span><input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} autoComplete="tel"/></label>
        </>}
        {tab==="signin" && <label>Email address or phone number<input required value={identifier} onChange={e=>setIdentifier(e.target.value)} autoComplete="username"/></label>}
        <label>{tab==="register"?"Create password":"Password"}<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={tab==="signin"?"current-password":"new-password"}/></label>
        {tab==="register" && <label>Repeat password<input type="password" required minLength={8} value={repeatPassword} onChange={e=>setRepeatPassword(e.target.value)} autoComplete="new-password"/></label>}
        {tab==="signin" && <div className="forgotLink"><Link href="/member/forgot-password">Forgot password?</Link></div>}
        {error && <div className="memberError" role="alert">{error}</div>}
        {message && <div className="memberSuccess" role="status">{message}</div>}
        <button className="memberSubmit" disabled={busy}>{busy?"Please wait…":tab==="signin"?"Sign in to member portal":"Create member account"} <span>→</span></button>
      </form>
      <div className="memberFoot"><LockKeyhole size={17}/> Secure member access · Staff accounts use a separate portal.</div>
    </section>
    <style jsx>{`
      .memberAuth{--member-plum:#56364f;--member-plum-dark:#39283a;--member-mauve:#76536d;--member-gold:#c9a66b;--member-cream:#f7f3ef;--member-ink:#302a30;--member-muted:#766e75;min-height:100svh;background:radial-gradient(ellipse at 85% 5%,#eadfe7 0,transparent 38%),var(--member-cream);color:var(--member-ink);padding:clamp(22px,5vw,48px) max(18px,calc((100vw - 1120px)/2));font-family:'DM Sans',Arial,sans-serif}
      .memberBrand{max-width:1120px;margin:0 auto clamp(38px,7vw,68px)}
      .memberBrandLink,.memberBrandLink:link,.memberBrandLink:visited,.memberBrandLink:hover,.memberBrandLink:active{display:inline-flex;align-items:center;gap:14px;text-decoration:none!important;color:var(--member-plum)!important}
      .brandIcon{width:58px;height:58px;border:1px solid var(--member-gold);border-radius:50%;display:grid;place-items:center;color:var(--member-gold);background:#fffaf5}
      .memberBrand b,.memberBrand small{display:block}.memberBrand b{font:700 19px var(--church-font);letter-spacing:1.2px}.memberBrand small{font-size:9px;letter-spacing:2.6px;margin-top:5px;color:var(--member-mauve)}
      .memberCard{max-width:730px;margin:0 auto;background:#fffdfb;border:1px solid #e5d9e1;padding:clamp(25px,6vw,52px);box-shadow:0 24px 70px rgba(57,40,58,.10);border-radius:3px}
      .memberEyebrow{font-size:11px;font-weight:800;letter-spacing:3px;color:var(--member-mauve)}
      .memberCard h1{font:700 clamp(36px,7vw,58px)/1.12 var(--church-font);letter-spacing:-1.2px;margin:27px 0 13px;color:var(--member-plum)}
      .memberCard h1 em{font-style:italic;color:var(--member-gold)}
      .memberCard>p{color:var(--member-muted);font-size:16px;line-height:1.7;margin:0 0 32px}
      .memberTabs{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #e7dfe4;margin-bottom:27px}
      .memberTabs button{display:flex;justify-content:center;align-items:center;gap:11px;background:transparent;border:0;border-bottom:3px solid transparent;padding:16px 8px;color:#857985;font-weight:700;font-size:14px;cursor:pointer;transition:color .18s,border-color .18s}
      .memberTabs button:hover{color:var(--member-plum)}.memberTabs button.active{border-color:var(--member-gold);color:var(--member-plum)}
      .memberForm{display:grid;gap:18px}.memberForm label{display:grid;gap:8px;color:var(--member-plum);font-weight:700;font-size:13px}
      .memberForm label span{font-weight:400;color:#918590;font-size:11px}
      .memberForm input{width:100%;box-sizing:border-box;border:1px solid #d9cbd5;border-radius:2px;padding:14px 14px;min-height:53px;background:#fff;color:var(--member-ink);font:400 15px 'DM Sans',Arial,sans-serif;outline:none;transition:border-color .18s,box-shadow .18s}
      .memberForm input:focus{border-color:var(--member-mauve);box-shadow:0 0 0 3px rgba(118,83,109,.13)}
      .memberForm input::placeholder{color:#a99eaa}
      .memberSubmit{width:100%;display:flex;justify-content:center;align-items:center;gap:20px;background:var(--member-plum);color:#fff;border:1px solid var(--member-plum);border-radius:2px;padding:17px 16px;font-weight:700;font-size:14px;cursor:pointer;margin-top:5px;transition:background .18s,border-color .18s}
      .memberSubmit:hover{background:var(--member-plum-dark);border-color:var(--member-plum-dark)}.memberSubmit:disabled{opacity:.65;cursor:wait}
      .memberError,.memberSuccess{padding:12px 14px;font-size:13px;line-height:1.5;border-radius:2px}.memberError{background:#fbefed;color:#963e38;border:1px solid #f0d5d1}.memberSuccess{background:#edf4ed;color:#35613e;border:1px solid #d8e8d9}
      .forgotLink{display:flex;justify-content:flex-end;margin-top:-7px}.forgotLink a{font-size:12px;font-weight:700;color:var(--member-mauve);text-decoration:none}.forgotLink a:hover{text-decoration:underline}.memberFoot{display:flex;align-items:flex-start;gap:11px;margin:25px 0 0;color:#857985;font-size:12px;line-height:1.7}.memberFoot svg{flex-shrink:0;margin-top:2px;color:var(--member-gold)}
      @media(max-width:600px){.memberAuth{padding:20px 14px 34px}.memberBrand{margin:8px 0 34px}.brandIcon{width:48px;height:48px}.memberBrand b{font-size:15px;letter-spacing:.8px}.memberBrand small{font-size:8px;letter-spacing:2px}.memberCard{padding:27px 20px 25px}.memberEyebrow{font-size:10px;letter-spacing:2.4px}.memberCard h1{font-size:clamp(34px,9vw,43px);margin:22px 0 12px}.memberCard>p{font-size:14px;margin-bottom:25px}.memberTabs button{font-size:13px;gap:8px;padding:15px 5px}.memberForm{gap:16px}.memberForm input{min-height:50px}.memberSubmit{padding:16px 12px}.memberFoot{font-size:11px}}
      @media(prefers-reduced-motion:reduce){.memberTabs button,.memberForm input,.memberSubmit{transition:none}}
    `}</style>
  </main>;
}
