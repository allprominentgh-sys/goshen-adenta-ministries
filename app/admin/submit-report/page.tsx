"use client";
import { FormEvent,useState } from "react";
import Link from "next/link";
import { ArrowLeft,Send } from "lucide-react";

export default function SubmitAdministratorReport(){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");setError("");const form=e.currentTarget;const payload=Object.fromEntries(new FormData(form).entries());try{const r=await fetch("/api/admin/administrator-reports",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not submit report.");setMessage("Report submitted to the Head Pastor.");form.reset();}catch(e){setError(e instanceof Error?e.message:"Could not submit report.");}finally{setBusy(false);}}
 return <main style={{minHeight:"100vh",background:"#f7f3f1",color:"#2b1b29",padding:"28px max(18px,5vw)"}}>
 <Link href="/administration" style={{color:"#68445f",textDecoration:"none"}}><ArrowLeft size={15} style={{verticalAlign:"middle"}}/> Administration dashboard</Link>
 <section style={{maxWidth:850,margin:"30px auto",background:"#fff",padding:28,borderRadius:16,border:"1px solid #e7dcdf"}}>
 <p style={{color:"#80536f",fontSize:11,fontWeight:800,letterSpacing:2}}>CHURCH ADMINISTRATION</p><h1 style={{fontSize:32,margin:"8px 0"}}>Submit report to Head Pastor</h1><p style={{color:"#806d79",lineHeight:1.6}}>Send an operational or administrative report for pastoral review. This does not grant access to the Pastor's private notes.</p>
 <form onSubmit={submit} style={{display:"grid",gap:14,marginTop:22}}>
 <label style={{display:"grid",gap:6}}>Report title<input name="title" required maxLength={180} placeholder="e.g. Monthly church operations report" style={field}/></label>
 <label style={{display:"grid",gap:6}}>Category<select name="report_type" style={field}><option value="general">General</option><option value="finance">Finance & stewardship</option><option value="membership">Membership</option><option value="ministries">Ministries</option><option value="events">Events & services</option><option value="operations">Operations & facilities</option><option value="governance">Governance & compliance</option><option value="communications">Records & communications</option></select></label>
 <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}><label style={{display:"grid",gap:6}}>Period start<input name="period_start" type="date" style={field}/></label><label style={{display:"grid",gap:6}}>Period end<input name="period_end" type="date" style={field}/></label></div>
 <label style={{display:"grid",gap:6}}>Executive summary<textarea name="summary" required rows={4} maxLength={12000} placeholder="Summarise the report…" style={field}/></label>
 <label style={{display:"grid",gap:6}}>Findings<textarea name="findings" rows={5} maxLength={12000} placeholder="Important updates, issues and supporting details…" style={field}/></label>
 <label style={{display:"grid",gap:6}}>Recommendations<textarea name="recommendations" rows={4} maxLength={12000} placeholder="Actions requiring pastoral attention…" style={field}/></label>
 <button disabled={busy} style={{justifySelf:"start",display:"flex",gap:8,alignItems:"center",background:"#542e4d",color:"#fff",border:0,borderRadius:9,padding:"12px 18px",fontWeight:700}}><Send size={15}/>{busy?"Submitting…":"Submit to Head Pastor"}</button>
 {message&&<p role="status" style={{color:"#26734b"}}>{message}</p>}{error&&<p role="alert" style={{color:"#a33b2b"}}>{error}</p>}
 </form></section></main>
}
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #ded2d9",borderRadius:8,padding:11,font:"inherit",color:"#2b1b29",background:"#fff"};
