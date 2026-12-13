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
      if (tab === "signin") { window.location.replace("/member"); return; }
      setMessage(data.message || "Registration received."); setTab("signin"); setPassword(""); setRepeatPassword("");
    } catch(err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
    finally { setBusy(false); }
  }
  return <main className="memberAuth">
    <header className="memberBrand"><Link href="/"><span className="brandIcon"><Church size={27}/></span><span><b>GOSHEN ADENTA MINISTRIES</b><small>MEMBER COMMUNITY</small></span></Link></header>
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
        {error && <div className="memberError" role="alert">{error}</div>}
        {message && <div className="memberSuccess" role="status">{message}</div>}
        <button className="memberSubmit" disabled={busy}>{busy?"Please wait…":tab==="signin"?"Sign in to member portal":"Create member account"} <span>→</span></button>
      </form>
      <div className="memberFoot"><LockKeyhole size={17}/> Secure member access · Staff accounts use a separate portal.</div>
    </section>
    <style jsx>{`
      .memberAuth{min-height:100vh;background:#f2f6fc;color:#203f78;padding:36px max(22px,calc((100vw - 1120px)/2));font-family:inherit}
      .memberBrand{max-width:1120px;margin:0 auto 68px}.memberBrand a,.memberBrand a:link,.memberBrand a:visited,.memberBrand a:hover,.memberBrand a:active{display:flex;align-items:center;gap:15px;text-decoration:none!important;color:#203f78!important}.brandIcon{width:58px;height:58px;border:1px solid #9bb5e0;border-radius:50%;display:grid;place-items:center}.memberBrand b,.memberBrand small{display:block}.memberBrand b{font:700 20px Georgia,serif;letter-spacing:1px}.memberBrand small{font-size:10px;letter-spacing:2px;margin-top:5px}
      .memberCard{max-width:730px;margin:0 auto;background:white;border:1px solid #dbe5f3;padding:clamp(25px,6vw,50px);box-shadow:0 20px 60px #1f3c7010}
      .memberEyebrow{font-size:12px;font-weight:800;letter-spacing:3px;color:#456fba}.memberCard h1{font:500 clamp(38px,7vw,58px) Georgia,serif;margin:28px 0 12px;color:#203f78}.memberCard h1 em{font-style:italic}.memberCard>p{color:#667794;font-size:17px;line-height:1.6;margin:0 0 35px}
      .memberTabs{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #dbe5f3;margin-bottom:26px}.memberTabs button{display:flex;justify-content:center;align-items:center;gap:12px;background:none;border:0;border-bottom:4px solid transparent;padding:17px 8px;color:#65748c;font-weight:700;font-size:15px;cursor:pointer}.memberTabs button.active{border-color:#315a9e;color:#203f78}
      .memberForm{display:grid;gap:19px}.memberForm label{display:grid;gap:9px;color:#203f78;font-weight:700;font-size:14px}.memberForm label span{font-weight:400;color:#8290a7;font-size:11px}.memberForm input{width:100%;box-sizing:border-box;border:1px solid #cbd8eb;padding:15px 14px;min-height:54px;background:#fff;color:#203f78;font:inherit;font-weight:400;outline:none}.memberForm input:focus{border-color:#315a9e;box-shadow:0 0 0 3px #315a9e18}
      .memberSubmit{display:flex;justify-content:center;align-items:center;gap:22px;background:#203f78;color:white;border:0;padding:20px 16px;font-weight:800;font-size:15px;cursor:pointer;margin-top:3px}.memberSubmit:disabled{opacity:.65}.memberError,.memberSuccess{padding:12px 14px;font-size:13px;line-height:1.5}.memberError{background:#fff0ee;color:#a43e34}.memberSuccess{background:#eaf5ed;color:#27613a}
      .memberFoot{display:flex;align-items:flex-start;gap:12px;margin:28px 0 0;color:#71819c;font-size:13px;line-height:1.6}.memberFoot svg{flex-shrink:0;margin-top:2px}
      @media(max-width:600px){.memberAuth{padding:24px 16px}.memberBrand{margin:12px 0 48px}.memberBrand b{font-size:16px}.memberCard{padding:25px 20px}.memberCard>p{font-size:15px}.memberTabs button{font-size:13px}}
    `}</style>
  </main>;
}
