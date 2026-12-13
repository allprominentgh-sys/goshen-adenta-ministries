"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
type Entry={id:number;entry_date:string;category:string;amount:string|number;payment_method:string;reference:string|null;description:string|null;created_at:string};
type Summary={total_income:string|number;month_income:string|number;entry_count:number};
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #ded2d9",borderRadius:8,padding:11,font:"inherit",background:"#fff",color:"#2b1b29"};
const card:React.CSSProperties={background:"#fff",border:"1px solid #e7dcdf",borderRadius:14,padding:20};
const label:React.CSSProperties={display:"grid",gap:6,fontWeight:650,fontSize:14};
const button:React.CSSProperties={background:"#542e4d",color:"#fff",border:0,borderRadius:9,padding:"12px 16px",fontWeight:750,cursor:"pointer"};
const money=(v:number|string)=>Number(v||0).toLocaleString("en-GH",{style:"currency",currency:"GHS",minimumFractionDigits:2});
export default function FinancePage(){
 const [entries,setEntries]=useState<Entry[]>([]),[summary,setSummary]=useState<Summary>({total_income:0,month_income:0,entry_count:0}),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState(""),[filter,setFilter]=useState("all");
 async function load(){try{const r=await fetch("/api/administration/finance",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load finance records.");setEntries(d.entries||[]);setSummary(d.summary||{total_income:0,month_income:0,entry_count:0});}catch(e){setError(e instanceof Error?e.message:"Could not load finance records.");}}
 useEffect(()=>{load();},[]);
 async function add(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setMessage("");const form=e.currentTarget,payload=Object.fromEntries(new FormData(form).entries());try{const r=await fetch("/api/administration/finance",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not save income record.");setMessage("Income record saved.");form.reset();await load();}catch(e){setError(e instanceof Error?e.message:"Could not save income record.");}finally{setBusy(false);}}
 const visible=entries.filter(x=>filter==="all"||x.category===filter);
 return <main style={{minHeight:"100vh",background:"#f7f3f1",color:"#2b1b29",padding:"26px max(18px,5vw)"}}>
 <Link href="/administration" style={{color:"#68445f",textDecoration:"none"}}>← Administration dashboard</Link>
 <header style={{maxWidth:1100,margin:"28px auto 22px"}}><p style={{color:"#80536f",fontSize:11,fontWeight:800,letterSpacing:2}}>CHURCH ADMINISTRATION · FINANCIAL MANAGEMENT</p><h1 style={{fontSize:34,margin:"8px 0"}}>Finance management</h1><p style={{color:"#806d79",lineHeight:1.6}}>Maintain the church income register for tithes, offerings, donations and other receipts. Financial records are retained for accountability.</p></header>
 <section style={{maxWidth:1100,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:14}}><article style={card}><small>Total recorded income</small><h2>{money(summary.total_income)}</h2></article><article style={card}><small>Income this month</small><h2>{money(summary.month_income)}</h2></article><article style={card}><small>Income entries</small><h2>{summary.entry_count}</h2></article></section>
 <section style={{maxWidth:1100,margin:"20px auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,360px),1fr))",gap:18,alignItems:"start"}}>
 <article style={card}><h2 style={{marginTop:0}}>Record income</h2><form onSubmit={add} style={{display:"grid",gap:12}}>
 <label style={label}>Date received<input name="entry_date" type="date" required defaultValue={new Date().toISOString().slice(0,10)} style={field}/></label>
 <label style={label}>Income category<select name="category" style={field}><option value="tithe">Tithe</option><option value="offering">Offering</option><option value="donation">Donation</option><option value="fundraising">Fundraising</option><option value="other">Other income</option></select></label>
 <label style={label}>Amount (GH₵)<input name="amount" type="number" required min="0.01" step="0.01" style={field} placeholder="0.00"/></label>
 <label style={label}>Payment method<select name="payment_method" style={field}><option value="cash">Cash</option><option value="mobile_money">Mobile Money</option><option value="bank_transfer">Bank transfer</option><option value="cheque">Cheque</option><option value="other">Other</option></select></label>
 <label style={label}>Transaction reference<input name="reference" maxLength={120} style={field} placeholder="Optional receipt or transaction ID"/></label>
 <label style={label}>Description<textarea name="description" rows={3} maxLength={500} style={field} placeholder="Optional details"/></label>
 <button disabled={busy} style={button}>{busy?"Saving…":"Save income record"}</button></form></article>
 <article style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2 style={{margin:0}}>Income register</h2><select value={filter} onChange={e=>setFilter(e.target.value)} style={{...field,width:"auto"}}><option value="all">All categories</option><option value="tithe">Tithes</option><option value="offering">Offerings</option><option value="donation">Donations</option><option value="fundraising">Fundraising</option><option value="other">Other</option></select></div>
 {error&&<p role="alert" style={{color:"#a33b2b"}}>{error}</p>}{message&&<p role="status" style={{color:"#26734b"}}>{message}</p>}
 {visible.length===0?<p style={{color:"#806d79",padding:"20px 0"}}>No income entries found.</p>:<div style={{display:"grid",gap:10,marginTop:16}}>{visible.map(x=><div key={x.id} style={{border:"1px solid #eadfe5",borderRadius:9,padding:12}}><div style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap"}}><b style={{textTransform:"capitalize"}}>{x.category}</b><b>{money(x.amount)}</b></div><p style={{margin:"5px 0",color:"#806d79",fontSize:13}}>{new Date(x.entry_date).toLocaleDateString("en-GB")} · {x.payment_method.replaceAll("_"," ")}</p>{x.reference&&<small>Reference: {x.reference}</small>}{x.description&&<p style={{marginBottom:0}}>{x.description}</p>}</div>)}</div>}</article></section>
 <p style={{maxWidth:1100,margin:"0 auto",color:"#806d79",fontSize:13}}>Audit safeguard: income entries are append-only in this workspace. Corrections should be handled through a documented adjustment process rather than deleting historical receipts.</p>
 </main>;
}
