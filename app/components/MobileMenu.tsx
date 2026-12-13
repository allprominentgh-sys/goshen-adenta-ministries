"use client";
import { useState } from "react";
import { Menu, X, ArrowRight } from "lucide-react";

const links = [
  ["Our Church", "#about"],
  ["Church Services", "#services"],
  ["Live Stream", "#live"],
  ["Church Events", "#events"],
  ["Church Program", "#programs"],
  ["Church Gallery", "#gallery"],
  ["Contact & Visit", "#contact"],\n  ["Join Us", "/member/login?mode=register"],
];

export default function MobileMenu() {
  const [open, setOpen] = useState(false);
  return (
    <div className="mobileNavWrap">
      <button className="mobilemenu" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(value => !value)}>
        {open ? <X size={27} /> : <Menu size={27} />}
      </button>
      {open && (
        <nav className="mobileNavPanel" aria-label="Mobile navigation">
          <div className="mobileNavHeading">EXPLORE GOSHEN</div>
          {links.map(([label, href]) => (
            <a href={href} key={href} onClick={() => setOpen(false)}>
              {label}<ArrowRight size={15} />
            </a>
          ))}
          <a className="mobileNavGive" href="#contact" onClick={() => setOpen(false)}>Give / Partner <ArrowRight size={15} /></a>
        </nav>
      )}
    </div>
  );
}
