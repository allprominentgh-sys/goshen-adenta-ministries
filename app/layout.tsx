import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Goshen Adenta Ministries", description: "A place of worship, hope and transformation in Adenta, Ghana." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
