"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

export default function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [navigating, setNavigating] = useState(false);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const link = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname === window.location.pathname && url.hash) return;
      if (url.pathname !== window.location.pathname) setNavigating(true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    setNavigating(false);
  }, [pathname]);

  return (
    <>
      <div className={`routeProgress ${navigating ? "routeProgressActive" : ""}`} aria-hidden="true">
        <span />
      </div>
      <div key={pathname} className="routePage" aria-live="polite">
        {children}
      </div>
      <style jsx global>{`
        .routeProgress{position:fixed;z-index:9999;top:0;left:0;right:0;height:3px;pointer-events:none;opacity:0;transition:opacity .18s ease}
        .routeProgressActive{opacity:1}
        .routeProgress span{display:block;width:32%;height:100%;background:linear-gradient(90deg,#c9a66b,#f1d99b,#8c55a2);transform:translateX(-110%);box-shadow:0 0 12px #c9a66b88}
        .routeProgressActive span{animation:routeProgressMove 1.05s ease-in-out infinite}
        .routePage{animation:routePageEnter .38s cubic-bezier(.2,.7,.2,1) both;transform-origin:top center}
        @keyframes routeProgressMove{0%{transform:translateX(-110%)}100%{transform:translateX(330%)}}
        @keyframes routePageEnter{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
        @media(prefers-reduced-motion:reduce){.routePage{animation:none}.routeProgress,.routeProgress span{animation:none;transition:none}}
      `}</style>
    </>
  );
}
