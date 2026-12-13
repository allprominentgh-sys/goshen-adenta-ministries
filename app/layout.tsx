import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Goshen Ministries, Adenta Branch", description: "Goshen Ministries, Adenta Branch — a place of worship, hope and transformation." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
