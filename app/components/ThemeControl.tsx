"use client";

import { useEffect, useState } from "react";

type ThemeMode = "system" | "light" | "dark";
const STORAGE_KEY = "goshen-theme-mode";

function applyTheme(mode: ThemeMode) {
  const dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

export default function ThemeControl() {
  const [mode, setMode] = useState<ThemeMode>("system");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as ThemeMode | null;
    const initial = saved === "light" || saved === "dark" || saved === "system" ? saved : "system";
    setMode(initial);
    applyTheme(initial);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => { if (initial === "system") applyTheme("system"); };
    media.addEventListener("change", onSystemChange);
    return () => media.removeEventListener("change", onSystemChange);
  }, []);

  const choose = (next: ThemeMode) => {
    setMode(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    applyTheme(next);
  };

  return (
    <div className="themeControl" role="group" aria-label="Appearance">
      <button type="button" onClick={() => choose("system")} aria-pressed={mode === "system"} title="Use device theme">System</button>
      <button type="button" onClick={() => choose("light")} aria-pressed={mode === "light"} title="Light mode">☀</button>
      <button type="button" onClick={() => choose("dark")} aria-pressed={mode === "dark"} title="Dark glass mode">☾</button>
    </div>
  );
}
