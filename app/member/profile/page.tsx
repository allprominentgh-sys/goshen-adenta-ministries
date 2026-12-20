"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, CheckCircle2, MapPin, BriefcaseBusiness, Phone, Mail, Heart, House, UserRound, Save, LoaderCircle } from "lucide-react";

type Profile = {
  first_name: string; last_name: string; email: string | null; phone: string | null;
  date_of_birth: string | null; address: string | null; occupation: string | null;
  hobbies: string | null; hometown: string | null; member_number?: string | null;
};
const empty: Profile = { first_name:"", last_name:"", email:"", phone:"", date_of_birth:"", address:"", occupation:"", hobbies:"", hometown:"" };

export default function MemberProfilePage() {
  const [profile,setProfile] = useState<Profile>(empty);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [success,setSuccess] = useState("");
  useEffect(() => {
    fetch("/api/member/profile",{cache:"no-store"}).then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Could not load member profile.");
      const p = d.profile;
      setProfile({...empty,...p,date_of_birth:p.date_of_birth ? String(p.date_of_birth).slice(0,10) : ""});
    }).catch(e => setError(e instanceof Error ? e.message : "Could not load profile.")).finally(()=>setLoading(false));
  },[]);
  const age = useMemo(() => {
    if (!profile.date_of_birth) return "";
    const dob = new Date(profile.date_of_birth+"T00:00:00");
    if (Number.isNaN(dob.getTime())) return "";
    const now = new Date();
    let years = now.getFullYear()-dob.getFullYear();
    if (now.getMonth()<dob.getMonth() || (now.getMonth()===dob.getMonth() && now.getDate()<dob.getDate())) years--;
    return years >= 0 ? String(years) : "";
  },[profile.date_of_birth]);
  function change(key:keyof Profile,value:string) {
    setProfile(p=>({...p,[key]:value})); setError(""); setSuccess("");
  }
  async function save(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const r=await fetch("/api/member/profile",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(profile)});
      const d=await r.json();
      if(!r.ok) throw new Error(d.error||"Could not save your profile.");
      setProfile({...empty,...d.profile,date_of_birth:d.profile.date_of_birth?String(d.profile.date_of_birth).slice(0,10):""});
      setSuccess(d.message||"Profile saved successfully.");
    } catch(e) { setError(e instanceof Error?e.message:"Could not save your profile."); }
    finally { setSaving(false); }
  }
  const fields = [
    {key:"address" as const,label:"Current location / Where you stay",placeholder:"e.g. Adenta, Accra",icon:MapPin,wide:true},
    {key:"occupation" as const,label:"Work / Occupation",placeholder:"e.g. Teacher, Business owner",icon:BriefcaseBusiness},
    {key:"date_of_birth" as const,label:"Date of birth",placeholder:"",icon:CalendarDays,type:"date"},
    {key:"phone" as const,label:"Phone number",placeholder:"e.g. +233 24 000 0000",icon:Phone,type:"tel"},
    {key:"email" as const,label:"Email address",placeholder:"name@example.com",icon:Mail,type:"email"},
    {key:"hometown" as const,label:"Hometown",placeholder:"Your hometown",icon:House},
    {key:"hobbies" as const,label:"Hobbies & interests",placeholder:"Tell us what you enjoy doing",icon:Heart,wide:true}
  ];
  return <main className="profilePage">
    <div className="profileShell">
      <Link href="/member" className="back"><ArrowLeft size={17}/> Member home</Link>
      <div className="eyebrow">GOSHEN MINISTRIES · MEMBER COMMUNITY</div>
      <div className="heading"><div><h1>My Profile</h1><p>Keep your details up to date so we can stay connected with you.</p></div><div className="profileAvatar"><UserRound size={30}/></div></div>
      {loading ? <div className="loading"><LoaderCircle className="spin"/> Loading your profile…</div> :
      <form className="profileCard" onSubmit={save}>
        <div className="cardHeading"><div><h2>{profile.first_name} {profile.last_name}</h2><p>{profile.member_number ? "Member No. "+profile.member_number : "Your personal and contact information"}</p></div><span className="editable">EDITABLE PROFILE</span></div>
        <div className="fieldGrid">
          {fields.map(({key,label,placeholder,icon:Icon,type,wide})=><label className={wide?"field wide":"field"} key={key}><span><Icon size={16}/>{label}</span>{key==="hobbies"?<textarea value={profile[key]||""} onChange={e=>change(key,e.target.value)} placeholder={placeholder} maxLength={1000} rows={3}/>:<input type={type||"text"} value={profile[key]||""} onChange={e=>change(key,e.target.value)} placeholder={placeholder} maxLength={key==="address"?500:255}/>}</label>)}
          <div className="field ageField"><span><CalendarDays size={16}/>Age</span><input value={age ? age+" years" : "Enter date of birth"} readOnly aria-label="Age calculated from date of birth"/></div>
        </div>
        <p className="ageNote">Your age is calculated automatically from your date of birth.</p>
        {error&&<div className="message error" role="alert">{error}</div>}
        {success&&<div className="message success" role="status"><CheckCircle2 size={17}/>{success}</div>}
        <div className="actions"><button disabled={saving} type="submit"><Save size={17}/>{saving?"Saving…":"Save profile"}</button><Link href="/member">Cancel</Link></div>
      </form>}
    </div>
    <style jsx>{`
      .profilePage{min-height:100svh;background:linear-gradient(145deg,#f7f4fa,#f1edf7);color:#2b1935;padding:28px 16px 60px;font-family:Arial,sans-serif}
      .profileShell{max-width:820px;margin:0 auto}.back{display:inline-flex;align-items:center;gap:8px;color:#5d1689;text-decoration:none;font-size:13px;font-weight:700}
      .eyebrow{margin-top:34px;font-size:10px;letter-spacing:2px;font-weight:800;color:#876a98}.heading{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:12px 0 24px}.heading h1{font:700 clamp(34px,7vw,48px) Georgia,serif;color:#51117a;margin:0}.heading p{font-size:13px;line-height:1.6;color:#7b6c84;margin:8px 0 0}.profileAvatar{width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:#eadcf1;color:#6a2590;flex-shrink:0}
      .profileCard{background:#fff;border:1px solid #e6ddea;border-radius:16px;padding:clamp(18px,4vw,30px);box-shadow:0 14px 38px #3210440d}.cardHeading{display:flex;justify-content:space-between;align-items:start;gap:12px;padding-bottom:20px;border-bottom:1px solid #f0eaf3}.cardHeading h2{font:700 clamp(22px,4vw,30px) Georgia,serif;margin:0;color:#392047}.cardHeading p{font-size:12px;color:#877b8e;margin:7px 0 0}.editable{font-size:9px;letter-spacing:1px;font-weight:800;color:#6e2b91;background:#f4ebf8;border-radius:30px;padding:8px 10px;white-space:nowrap}
      .fieldGrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:17px 15px;margin-top:23px}.field{display:grid;gap:8px;min-width:0}.field>span{display:flex;align-items:center;gap:8px;color:#60436f;font-size:12px;font-weight:700}.field>span svg{color:#8c5ba3}.field input,.field textarea{width:100%;min-width:0;border:1px solid #e4dbe9;border-radius:9px;background:#fdfbfd;color:#33213c;padding:13px 12px;font:14px Arial,sans-serif;outline:none}.field input:focus,.field textarea:focus{border-color:#8a4cab;box-shadow:0 0 0 3px #8a4cab19}.field textarea{resize:vertical;line-height:1.5}.wide{grid-column:1/-1}.ageField input{background:#f6f2f8;color:#77677f}.ageNote{font-size:11px;color:#897b90;margin:12px 0 0}.message{display:flex;align-items:center;gap:8px;border-radius:8px;padding:12px;margin-top:18px;font-size:12px}.error{background:#fff0ef;color:#a53e37}.success{background:#effaf1;color:#24743a}.actions{display:flex;align-items:center;gap:18px;margin-top:24px}.actions button{display:flex;align-items:center;justify-content:center;gap:9px;background:#5e0d88;color:#fff;border:0;border-radius:9px;padding:13px 18px;font-weight:700;font-size:13px;cursor:pointer}.actions button:disabled{opacity:.6;cursor:wait}.actions>a{color:#75677c;text-decoration:none;font-size:13px}.loading{display:flex;align-items:center;gap:10px;padding:28px;background:white;border-radius:12px;color:#715681;font-size:13px}.spin{animation:spin 1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
      @media(max-width:560px){.profilePage{padding:22px 13px 45px}.eyebrow{margin-top:27px;font-size:9px}.heading{margin-bottom:18px}.fieldGrid{grid-template-columns:1fr;gap:15px}.wide{grid-column:auto}.profileAvatar{width:48px;height:48px}.cardHeading{flex-direction:column}.editable{align-self:flex-start}.actions{flex-wrap:wrap}}
    `}</style>
  </main>;
}
