import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Anton, Instrument_Serif, Inter_Tight, JetBrains_Mono } from "next/font/google";
import Bag from "@/components/bag/Bag";
import Cursor from "@/components/Cursor";
import Footer from "@/components/Footer";
import Grain from "@/components/Grain";
import Header from "@/components/Header";
import PageTransition from "@/components/PageTransition";
import Preloader from "@/components/Preloader";
import { preloaderScript } from "@/lib/intro";
import SmoothScroll from "@/components/SmoothScroll";
import { liteScript } from "@/lib/motion";
import { SITE_URL } from "@/lib/site";
import "./globals.css";

const anton = Anton({ variable: "--font-anton", weight: "400", subsets: ["latin"] });
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

const description = "India's answer to polyester world. 100% combed cotton menswear from Mumbai: preshrunk, made in India, gets softer every wash.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "DUGAZI — Only cotton allowed", template: "%s — DUGAZI" },
  description,
  applicationName: "DUGAZI",
  openGraph: { type: "website", siteName: "DUGAZI", locale: "en_IN", title: "DUGAZI — Only cotton allowed", description },
  twitter: { card: "summary_large_image", title: "DUGAZI — Only cotton allowed", description },
};

export const viewport: Viewport = { themeColor: "#800020" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${anton.variable} ${instrumentSerif.variable} ${interTight.variable} ${jetbrainsMono.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: preloaderScript + liteScript }} />
      </head>
      <body className="min-h-svh bg-burgundy text-cream">
        <SmoothScroll />
        <Preloader />
        <Header />
        {children}
        <Suspense>
          <Footer />
        </Suspense>
        <Suspense>
          <Bag />
        </Suspense>
        <PageTransition />
        <Cursor />
        <Grain />
      </body>
    </html>
  );
}
