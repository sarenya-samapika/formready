import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";

// next/font serves these from this site, so visitors make no request to Google.
const heading = Fraunces({ subsets: ["latin"], variable: "--font-heading" });
const body = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "FormReady – check exam form photos and signatures before you upload",
  description:
    "Check and fix your photo, signature and documents against exam and job application upload rules. Your files stay on your device.",
  applicationName: "FormReady",
};

export const viewport: Viewport = { themeColor: "#f5ecdb" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
