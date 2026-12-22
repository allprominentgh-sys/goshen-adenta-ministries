"use client";
import { useEffect } from "react";
export default function MemberHomeRedirect(){
 useEffect(()=>{ window.location.replace("/member/mobile-app"); },[]);
 return <main style={{minHeight:"100svh",display:"grid",placeItems:"center",fontFamily:"Arial,sans-serif",color:"#5b0b89"}}>Opening the Goshen member app…</main>;
}
