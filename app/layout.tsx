import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agentic AI Guardian — Digital Arrest Simulator",
  description:
    "An interactive demo showing how an AI Guardian intervenes in real-time during sophisticated digital-arrest scam calls. Built for hackathon demonstration.",
  keywords: [
    "AI",
    "scam detection",
    "digital arrest",
    "cybersecurity",
    "agentic AI",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-grid bg-slate-50">{children}</body>
    </html>
  );
}
