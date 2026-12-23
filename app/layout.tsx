import type { Metadata, Viewport } from "next";

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
import "./globals.css";
import PageTransition from "./components/PageTransition";
import ThemeControl from "./components/ThemeControl";
const siteUrl = "https://goshenmin-adenta.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Goshen Ministries, Adenta | Church in Adenta, Accra, Ghana",
    template: "%s | Goshen Ministries, Adenta",
  },
  description: "Welcome to Goshen Ministries, Adenta Branch in Greater Accra, Ghana. Find our worship services, church programmes, live stream and community activities.",
  applicationName: "Goshen Ministries, Adenta Branch",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Goshen Ministries, Adenta Branch",
    title: "Goshen Ministries, Adenta | Church in Adenta, Accra, Ghana",
    description: "A place to belong, grow in faith and worship together. Explore services, programmes and the Goshen Adenta church community.",
    locale: "en_GH",
  },
  twitter: {
    card: "summary_large_image",
    title: "Goshen Ministries, Adenta",
    description: "Worship, grow in faith and connect with Goshen Ministries, Adenta Branch in Accra, Ghana.",
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true } },
};
const churchStructuredData = {
  "@context": "https://schema.org",
  "@type": "Church",
  name: "Goshen Ministries, Adenta Branch",
  url: "https://goshenmin-adenta.com/",
  description: "A Christian church community in Adenta, Greater Accra, Ghana, welcoming people to worship, grow in faith and fellowship.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Adenta",
    addressRegion: "Greater Accra",
    addressCountry: "GH",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <ThemeControl />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(churchStructuredData).replace(/</g, "\\u003c") }}
        />
        <PageTransition>{children}</PageTransition>
      </body>
    </html>
  );
}
