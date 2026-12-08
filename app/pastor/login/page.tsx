"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { Church, LockKeyhole } from "lucide-react";

export default function PastorLogin() {
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    try{
      const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Unable to sign in.");
      if(data.role!=="pastor"){await fetch("/api/admin/logout",{method:"POST"});throw new Error("This account is not authorised for the Pastor portal.");}
      window.location.href="/pastor";
    }catch(err){setError(err instanceof Error?err.message:"Sign-in failed.");}
    finally{setBusy(false);}
  }
  return <main className="authPage"><section className="authCard"><Link className="authBrand" href="/"><span><Church/></span><b>GOSHEN<small>ADENTA MINISTRIES</small></b></Link><div className="authEyebrow"><LockKeyhole size={15}/> PASTORAL OVERSIGHT</div><h1>Welcome <em>Pastor.</em></h1><p>Sign in to review church records and submit pastoral reports.</p><form onSubmit={submit}><label>Email address<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Your pastor account email"/></label><label>Password<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password"/></label>{error&&<div className="authError" role="alert">{error}</div>}<button disabled={busy}>{busy?"Signing in…":"Sign in to Pastor portal"}</button></form><small className="authFoot">Authorised Pastor account only · <Link href="/">Return to website</Link></small></section></main>;
}
