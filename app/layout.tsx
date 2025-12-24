import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar, Footer } from "@/components/layout/Navbar";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CrowdSense | AI-Powered Crowd Monitoring",
  description:
    "Privacy-preserving, real-time crowd density monitoring for smart campuses. Make informed decisions about when to visit common areas.",
  keywords: [
    "crowd monitoring",
    "AI",
    "privacy",
    "smart campus",
    "crowd density",
    "real-time analytics",
  ],
  authors: [{ name: "CrowdSense Team" }],
  openGraph: {
    title: "CrowdSense | AI-Powered Crowd Monitoring",
    description:
      "Privacy-preserving, real-time crowd density monitoring for smart campuses.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} font-sans antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <Navbar />
        <main className="flex-1 pt-6">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
