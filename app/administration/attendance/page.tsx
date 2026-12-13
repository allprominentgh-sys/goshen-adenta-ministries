"use client";
import { useEffect,useState } from "react";
import Link from "next/link";

type Entry={id:number;attendee_name:string;attendee_type:string;service_name:string;attendance_date:string;status:string;notes:string|null;recorded_by_name:string|null;created_at:string};
const field:React.CSSProperties={width:"100%",boxSizing:"border-box",border:"1px solid #ded2d9",borderRadius:8,padding:11,font:"inherit",background:"#fff",color:"#2b1b29"};
export default function AttendancePage(){
 const [entries,setEntries]=useState<Entry[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[error,setError]=useState("");
 const [filterDate,setFilterDate]=useState(new Date().toISOString().slice(0,10));
 async function load(){try{const r=await fetch("/api/administration/attendance",{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not load attendance.");setEntries(d.entries||[]);}catch(e){setError(e instanceof Error?e.message:"Could not load attendance.");}}
 useEffect(()=>{load();},[]);
 async function add(e:React.FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError("");setMessage("");const form=e.currentTarget;const data=Object.fromEntries(new FormData(form).entries());try{const r=await fetch("/api/administration/attendance",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not save attendance.");setMessage("Attendance record saved.");form.reset();setFilterDate(String(data.attendance_date));await load();}catch(e){setError(e instanceof Error?e.message:"Could not save attendance.");}finally{setBusy(false);}}
 async function remove(id:number){if(!window.confirm("Delete this attendance record?"))return;setBusy(true);setError("");try{const r=await fetch("/api/administration/attendance",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Could not delete record.");setMessage("Attendance record deleted.");await load();}catch(e){setError(e instanceof Error?e.message:"Could not delete record.");}finally{setBusy(false);}}
 const filtered=entries.filter(x=>x.attendance_date.slice(0,10)===filterDate);
 const present=filtered.filter(x=>x.status==="present").length,absent=filtered.filter(x=>x.status==="absent").length;
 return <main style={{minHeight:"100vh",background:"#f7f3f1",color:"#2b1b29",padding:"26px max(18px,5vw)"}}>
 <Link href="/administration" style={{color:"#68445f",textDecoration:"none"}}>← Administration dashboard</Link>
 <header style={{maxWidth:1100,margin:"28px auto 22px"}}><p style={{color:"#80536f",fontSize:11,fontWeight:800,letterSpacing:2}}>CHURCH ADMINISTRATION</p><h1 style={{fontSize:34,margin:"8px 0"}}>Attendance management</h1><p style={{color:"#806d79",lineHeight:1.6}}>Record attendance for worship services, church meetings, workers and ministry activities. Media access is not required for this administrative function.</p></header>
 <section style={{maxWidth:1100,margin:"0 auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:14}}>
 <article style={card}><small>Present on selected date</small><h2>{present}</h2></article><article style={card}><small>Marked absent</small><h2>{absent}</h2></article><article style={card}><small>Total records on selected date</small><h2>{filtered.length}</h2></article>
 </section>
 <section style={{maxWidth:1100,margin:"20px auto",display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,360px),1fr))",gap:18,alignItems:"start"}}>
 <article style={card}><h2 style={{marginTop:0}}>Record attendance</h2><form onSubmit={add} style={{display:"grid",gap:12}}>
 <label style={label}>Attendee full name<input name="attendee_name" required maxLength={160} style={field} placeholder="Full name"/></label>
 <label style={label}>Attendee category<select name="attendee_type" style={field}><option value="member">Church member</option><option value="worker">Worker / volunteer</option><option value="visitor">Visitor</option></select></label>
 <label style={label}>Service or meeting<input name="service_name" required maxLength={160} style={field} placeholder="e.g. Sunday First Service"/></label>
 <label style={label}>Attendance date<input name="attendance_date" type="date" required defaultValue={new Date().toISOString().slice(0,10)} style={field}/></label>
 <label style={label}>Attendance status<select name="status" style={field}><option value="present">Present</option><option value="absent">Absent</option></select></label>
 <label style={label}>Notes<textarea name="notes" rows={3} maxLength={2000} style={field} placeholder="Optional notes"/></label>
 <button disabled={busy} style={button}>{busy?"Saving…":"Save attendance"}</button></form></article>
 <article style={card}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2 style={{margin:0}}>Attendance register</h2><input aria-label="Filter attendance date" type="date" value={filterDate} onChange={e=>setFilterDate(e.target.value)} style={{...field,width:"auto"}}/></div>
 {error&&<p role="alert" style={{color:"#a33b2b"}}>{error}</p>}{message&&<p role="status" style={{color:"#26734b"}}>{message}</p>}
 {filtered.length===0?<p style={{color:"#806d79",padding:"20px 0"}}>No attendance records for this date.</p>:<div style={{display:"grid",gap:10,marginTop:16}}>{filtered.map(x=><div key={x.id} style={{border:"1px solid #eadfe5",borderRadius:9,padding:12,display:"flex",justifyContent:"space-between",gap:10,alignItems:"start"}}><div><b>{x.attendee_name}</b><p style={{margin:"5px 0",color:"#806d79",fontSize:13}}>{x.service_name} · {x.attendee_type} · {x.status}</p>{x.notes&&<small>{x.notes}</small>}</div><button disabled={busy} onClick={()=>remove(x.id)} style={{...button,background:"#8b3c45",padding:"8px 10px"}}>Delete</button></div>)}</div>}</article></section>
 </main>;
}
const card:React.CSSProperties={background:"#fff",border:"1px solid #e7dcdf",borderRadius:14,padding:20};
const label:React.CSSProperties={display:"grid",gap:6,fontWeight:650,fontSize:14};
const button:React.CSSProperties={background:"#542e4d",color:"#fff",border:0,borderRadius:9,padding:"12px 16px",fontWeight:750,cursor:"pointer"};
