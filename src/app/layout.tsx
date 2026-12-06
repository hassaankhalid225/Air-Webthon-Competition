import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { themeInitScript } from "@/lib/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Pakka — COD orders that actually arrive",
    template: "%s · Pakka",
  },
  description:
    "Paste a WhatsApp or Instagram chat, get a clean order, and let your customer confirm with one tap before you ship. Built for Pakistani Cash-on-Delivery sellers.",
  applicationName: "Pakka",
};

export const viewport: Viewport = {
  themeColor: [{ color: "#f6f4ee" }],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full bg-paper text-ink">{children}</body>
    </html>
  );
}
