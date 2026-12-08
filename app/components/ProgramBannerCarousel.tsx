"use client";
import {useRef} from "react";
import {ArrowLeft,ArrowRight} from "lucide-react";
type Banner={id:string;title:string;subtitle:string|null;image_url:string;button_label:string|null;button_url:string|null};
export default function ProgramBannerCarousel({banners}:{banners:Banner[]}){
 const rail=useRef<HTMLDivElement>(null);
 function move(direction:number){if(!rail.current)return;const card=rail.current.querySelector<HTMLElement>(".programBanner");const amount=card?card.offsetWidth+18:420;rail.current.scrollBy({left:direction*amount,behavior:"smooth"});}
 return <div className="programCarousel"><div className="programCarouselControls"><span>Swipe or use arrows to explore programmes</span><div><button type="button" aria-label="Previous programme" onClick={()=>move(-1)}><ArrowLeft size={17}/></button><button type="button" aria-label="Next programme" onClick={()=>move(1)}><ArrowRight size={17}/></button></div></div><div className="programCarouselRail" ref={rail}>{banners.map(b=><article className="programBanner" key={b.id} style={{backgroundImage:`linear-gradient(90deg,rgba(37,23,39,.88),rgba(37,23,39,.15)),url("${b.image_url}")`}}><div className="bannerContent"><span>GOSHEN ADENTA MINISTRIES</span><h3>{b.title}</h3>{b.subtitle&&<p>{b.subtitle}</p>}{b.button_url&&<a href={b.button_url}>{b.button_label||"Learn more"} <ArrowRight size={15}/></a>}</div></article>)}</div></div>;
}
