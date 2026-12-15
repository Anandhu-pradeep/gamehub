import type { Metadata } from "next";
import { Inter, Sora, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "GameHub — One place. Countless ways to play.",
  description:
    "Discover and play instant browser games or launch private multiplayer rooms with friends on GameHub.",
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
      className={`${inter.variable} ${sora.variable} ${spaceGrotesk.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#080D16] text-[#F4F7FA]">
        <AppProviders>
          <div id="gamehub-root" className="min-h-full flex flex-col">
            {children}
          </div>
        </AppProviders>
      </body>
    </html>
  );
}
