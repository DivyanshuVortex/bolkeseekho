import type { Metadata, Viewport } from "next";
import "./globals.css";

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
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0f172a",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi">
      <head>
        {/*
          No remote fonts. We rely on system Noto Sans Devanagari (pre-installed on most
          Android phones) with system-ui fallback. This keeps the app fully offline-capable
          and within the "no CDN at runtime" rule.
        */}
      </head>
      <body>{children}</body>
    </html>
  );
}
