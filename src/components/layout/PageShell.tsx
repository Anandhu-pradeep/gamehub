"use client";

import React from "react";
import Link from "next/link";
import { Game } from "@/data/games";
import { Navbar } from "@/components/layout/Navbar";

interface PageShellProps {
  children: React.ReactNode;
  games?: Game[];
}

export function PageShell({ children, games = [] }: PageShellProps) {
  return (
    <div className="relative min-h-screen flex flex-col bg-[#080D16] text-[#F4F7FA] overflow-x-hidden">
      {/* Subtle Ambient Midnight Emerald + Sapphire Glow */}
      <div className="pointer-events-none fixed inset-x-0 -top-40 z-0 flex justify-center overflow-hidden">
        <div className="h-[340px] w-[680px] rounded-full bg-gradient-to-r from-[#00D6A0]/10 via-[#00C8D7]/8 to-[#246BFD]/12 blur-3xl" />
      </div>

      <Navbar games={games} />

      <div className="relative z-10 flex-1">{children}</div>

      <footer className="relative z-10 border-t border-white/[0.08] bg-[#080D16]/90 pt-6 pb-24 lg:pb-7">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-xs text-[#718096]">
          <div className="flex items-center gap-2">
            <span className="font-heading font-bold text-[#F4F7FA]">
              Game<span className="text-[#00D6A0]">Hub</span>
            </span>
            <span>·</span>
            <span className="text-[#A6B3C5]">One place. Countless ways to play.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-[#00D6A0] transition-colors">
              Home
            </Link>
            <Link href="/friends" className="hover:text-[#00D6A0] transition-colors">
              Join Friends
            </Link>
            <Link href="/games" className="hover:text-[#00C8D7] transition-colors">
              All Games
            </Link>
            <Link href="/recently-played" className="hover:text-[#00C8D7] transition-colors">
              History
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
