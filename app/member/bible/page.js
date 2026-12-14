"use client";

import Link from "next/link";

export default function MemberBiblePage() {
  return (
    <main style={{maxWidth:760,margin:"0 auto",padding:"32px 20px",fontFamily:"Arial,sans-serif",color:"#203f78"}}>
      <Link href="/member" style={{color:"inherit"}}>← Member home</Link>
      <p style={{letterSpacing:2,fontSize:12,fontWeight:700,marginTop:32}}>GOSHEN MINISTRIES · MEMBER COMMUNITY</p>
      <h1 style={{fontFamily:"Georgia,serif",fontSize:38}}>Daily Scripture</h1>
      <p>Read the daily Bible passage, reflect on God’s Word and grow in faith.</p>
      <section style={{marginTop:24,padding:24,background:"#fff",border:"1px solid #dbe5f3",borderRadius:12}}>
        <h2 style={{fontFamily:"Georgia,serif"}}>Scripture of the day</h2>
        <p>The daily reading will appear here when published by the church.</p>
      </section>
    </main>
  );
}
