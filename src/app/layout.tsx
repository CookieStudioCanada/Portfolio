import type { Metadata } from "next";
import { Fredoka, Outfit } from "next/font/google";
import "./globals.css";

const display = Fredoka({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const sans = Outfit({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://voyage-gallery.apps.grok.bot"),
  title: "Pierre-Marc's Voyage",
  description: "A colorful travel gallery for Pierre-Marc — Project Voyage.",
  openGraph: {
    title: "Pierre-Marc's Voyage",
    description: "Stamps, stories & sunsets — Pierre-Marc's colorful voyage log.",
    images: [{ url: "/og.jpg", width: 1200, height: 630, type: "image/jpeg" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pierre-Marc's Voyage",
    images: ["/og.jpg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-[#1e1b4b]">{children}</body>
    </html>
  );
}