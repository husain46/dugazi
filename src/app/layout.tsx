import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "DUGAZI — Only cotton allowed",
  description: "India's answer to polyester world. 100% combed cotton menswear, made in Mumbai.",
};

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
        <Footer />
        <Bag />
        <PageTransition />
        <Cursor />
        <Grain />
      </body>
    </html>
  );
}
