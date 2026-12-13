import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GAMEHUB — PLAY YOUR WAY.",
  description:
    "Discover and play instant browser games or launch private multiplayer rooms with friends on GAMEHUB.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://gamehub.anandhupradeep.com"
  ),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#0B0718] text-[#F5F0FF]">
        <AppProviders>
          <div id="gamehub-root" className="min-h-full flex flex-col">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
