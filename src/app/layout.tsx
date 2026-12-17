import type { Metadata, Viewport } from "next";
import { LangProvider } from "@/components/Lang";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "আমার খাবারের অ্যালবাম · My Food Album",
  description: "কত রকম খাবারের স্বাদ নিয়েছেন আপনি? পছন্দের খাবার দিয়ে নিজের অ্যালবাম সাজান, ছবি নামান, বন্ধুদের দেখান।",
  openGraph: {
    title: "আমার খাবারের অ্যালবাম",
    description: "আপনার খাবারের গল্প, আপনার অ্যালবামে!",
    siteName: "আমার খাবারের অ্যালবাম",
    locale: "bn_BD",
    type: "website",
  },
};
export const viewport: Viewport = { themeColor: "#173D32", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <head>
        <link rel="preload" href="/fonts/noto-sans-bengali-bengali-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/noto-serif-bengali-bengali-700-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">
        <LangProvider>{children}</LangProvider>
      </body>
    </html>
  );
}