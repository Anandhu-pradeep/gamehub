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
    <div className="min-h-screen flex flex-col bg-[#0B0718] text-[#F5F0FF]">
      <Navbar games={games} />
      <div className="flex-1">{children}</div>
      <footer className="border-t border-[#302442]/80 bg-[#0B0718] py-7">
        <div className="mx-auto flex max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-xs text-[#716783]">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#F5F0FF]">GAMEHUB</span>
            <span>·</span>
            <span className="text-[#A69BBE]">PLAY YOUR WAY.</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/games" className="hover:text-[#C4A7FF] transition-colors">
              All Games
            </Link>
            <Link
              href="/recently-played"
              className="hover:text-[#C4A7FF] transition-colors"
            >
              Recently Played
            </Link>
            <Link href="/friends" className="hover:text-[#C4A7FF] transition-colors">
              Play With Friends
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
