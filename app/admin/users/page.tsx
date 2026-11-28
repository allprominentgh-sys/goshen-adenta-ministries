"use client";
import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck, UserPlus } from "lucide-react";

export default function MediaAccountPage() {
  const [name,setName]=useState("Media Department");
  const [email,setEmail]=useState("media@goshen-adenta.com");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if(password!==confirm){setError("The passwords do not match.");return;}
    setBusy(true);
    try {
      const response=await fetch("/api/admin/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,email,password})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Account creation failed.");
      setMessage("Media Department account created successfully. Share the login details securely with the authorised team member.");
      setPassword("");setConfirm("");
    } catch(e) { setError(e instanceof Error?e.message:"Could not create account."); }
    finally { setBusy(false); }
  }

  const field:React.CSSProperties={width:"100%",height:48,border:"1px solid #e2d8d4",borderRadius:4,background:"#fff",padding:"0 13px",fontSize:14,color:"#302a30"};
  return <main style={{minHeight:"100vh",background:"#f7f2ee",padding:"32px 18px",color:"#302a30"}}>
    <div style={{maxWidth:620,margin:"0 auto"}}>
      <Link href="/admin" style={{display:"inline-flex",gap:8,alignItems:"center",color:"#72556a",textDecoration:"none",fontSize:13,marginBottom:28}}><ArrowLeft size={16}/> Back to Admin</Link>
      <section style={{background:"#fffdfa",border:"1px solid #e7ddd7",borderRadius:10,padding:"clamp(22px,5vw,40px)",boxShadow:"0 18px 55px rgba(54,37,49,.07)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10,color:"#94744f",fontSize:11,fontWeight:700,letterSpacing:2}}><ShieldCheck size={18}/> SUPER ADMIN ONLY</div>
        <h1 style={{fontFamily:"Georgia,serif",fontSize:"clamp(30px,7vw,42px)",fontWeight:500,margin:"18px 0 8px"}}>Create media <i style={{color:"#b99b70"}}>account.</i></h1>
        <p style={{color:"#766e75",fontSize:14,lineHeight:1.7,marginBottom:26}}>Create a restricted login for the Goshen Adenta Ministries Media Department.</p>
        <form onSubmit={submit} style={{display:"grid",gap:10}}>
          <label htmlFor="media-name">Account name</label><input id="media-name" value={name} onChange={e=>setName(e.target.value)} required style={field}/>
          <label htmlFor="media-email">Email address</label><input id="media-email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required style={field}/>
          <label htmlFor="media-password">Password (minimum 12 characters)</label><input id="media-password" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={12} style={field}/>
          <label htmlFor="media-confirm">Confirm password</label><input id="media-confirm" type="password" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required minLength={12} style={field}/>
          {error&&<p role="alert" style={{color:"#9a4038",background:"#fff1ef",padding:12}}>{error}</p>}
          {message&&<p role="status" style={{color:"#28613a",background:"#eef7ef",padding:12}}>{message}</p>}
          <button disabled={busy} type="submit" style={{height:49,marginTop:14,background:"#50394d",color:"#fff",border:0,borderRadius:4,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:10}}><UserPlus size={17}/>{busy?"Creating account…":"Create Media Account"}</button>
        </form>
        <p style={{fontSize:11,color:"#8b7e83",lineHeight:1.6,marginTop:20}}>Media role only. This account cannot access the main administration workspace or create staff accounts.</p>
      </section>
    </div>
  </main>;
}
