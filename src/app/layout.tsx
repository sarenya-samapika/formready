import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FormReady",
  description: "Check files against exam and job application upload rules, entirely in your browser.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
