"use client";
import { FormEvent, useState } from "react";
import { Church, LockKeyhole } from "lucide-react";
import Link from "next/link";

export default function AdminLogin() {
  const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError("");try{const r=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});const data=await r.json();if(!r.ok)throw new Error(data.error||"Unable to sign in.");const next=new URLSearchParams(window.location.search).get("next");window.location.href=next?.startsWith("/admin")?next:"/admin";}catch(err){setError(err instanceof Error?err.message:"Sign-in failed.");}finally{setBusy(false);}}
  return <main className="authPage"><section className="authCard"><Link className="authBrand" href="/"><span><Church/></span><b>GOSHEN<small>ADENTA MINISTRIES</small></b></Link><div className="authEyebrow"><LockKeyhole size={15}/> SECURE ADMINISTRATION</div><h1>Welcome <em>back.</em></h1><p>Sign in to manage the Goshen church workspace.</p><form onSubmit={submit}><label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="admin@goshen-ad.com"/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Enter your password"/></label>{error&&<div className="authError">{error}</div>}<button disabled={busy}>{busy?"Signing in…":"Sign in to workspace"}</button></form><small className="authFoot">Authorised church personnel only · <Link href="/">Return to website</Link></small></section></main>;
}
