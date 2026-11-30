import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const baloo2 = localFont({
  src: [
    { path: "../fonts/baloo-2-devanagari-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/baloo-2-latin-700-normal.woff2", weight: "700", style: "normal" },
    { path: "../fonts/baloo-2-devanagari-800-normal.woff2", weight: "800", style: "normal" },
    { path: "../fonts/baloo-2-latin-800-normal.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-headline",
  display: "swap",
  fallback: ["Noto Sans Devanagari", "system-ui", "sans-serif"],
});

const poppins = localFont({
  src: [
    { path: "../fonts/poppins-devanagari-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/poppins-latin-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/poppins-devanagari-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/poppins-latin-500-normal.woff2", weight: "500", style: "normal" },
    { path: "../fonts/poppins-devanagari-600-normal.woff2", weight: "600", style: "normal" },
    { path: "../fonts/poppins-latin-600-normal.woff2", weight: "600", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
  fallback: ["Noto Sans Devanagari", "system-ui", "sans-serif"],
});

const kalam = localFont({
  src: [
    { path: "../fonts/kalam-devanagari-400-normal.woff2", weight: "400", style: "normal" },
    { path: "../fonts/kalam-latin-400-normal.woff2", weight: "400", style: "normal" },
  ],
  variable: "--font-hand",
  display: "swap",
  fallback: ["Noto Sans Devanagari", "cursive", "sans-serif"],
});

export const metadata: Metadata = {
  title: "BolKeSeekho — बोलकर सीखो",
  description:
    "Voice-first learning companion for Class 6–8 students in Hindi-medium schools. Speak Hindi, Hinglish or English.",
  applicationName: "BolKeSeekho",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F5F1DE",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi" className={`${baloo2.variable} ${poppins.variable} ${kalam.variable}`}>
      <head>
        {/*
          All fonts are self-hosted in src/fonts/ via next/font/local so the app
          stays 100% offline-capable with zero runtime CDN requests.
        */}
      </head>
      <body>{children}</body>
    </html>
  );
}
