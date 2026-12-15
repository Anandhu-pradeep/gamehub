"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Home,
  Plus,
  Search,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Game } from "@/data/games";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { GameHubLogo } from "@/components/layout/GameHubLogo";

interface NavbarProps {
  games?: Game[];
}

export function Navbar({ games = [] }: NavbarProps) {
  const pathname = usePathname();
  const { visitorName, previousSavedName, openWelcomeDialog } = useVisitor();
  const { room } = useMultiplayer();
  const [searchOpen, setSearchOpen] = useState(false);

  const displayVisitor = visitorName || previousSavedName || "Player";
  const initial = displayVisitor.trim().charAt(0).toUpperCase() || "P";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const isFriendsActive = pathname === "/friends" || pathname.startsWith("/friends/");
  const isHomeActive = !isFriendsActive;

  const primaryNav = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      active: isHomeActive,
    },
    {
      label: "Join Friends",
      href: "/friends",
      icon: Users,
      active: isFriendsActive,
    },
  ];

  return (
    <>
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080D16]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand Logo + Exactly Two Primary Links (Desktop) */}
          <div className="flex items-center gap-7 min-w-0">
            <Link href="/" className="group transition-transform hover:scale-[1.02]">
              <GameHubLogo showTagline size="md" />
            </Link>

            <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1.5">
              {primaryNav.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "relative inline-flex items-center gap-2 rounded-[12px] px-4 py-2 text-sm font-medium transition-all",
                      item.active
                        ? "bg-[#121E2E] text-[#00D6A0] shadow-sm shadow-[#00D6A0]/15 border border-[#00D6A0]/30"
                        : "text-[#A6B3C5] hover:bg-[#101B2B] hover:text-[#F4F7FA] border border-transparent"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                    {item.active && (
                      <span className="absolute inset-x-4 -bottom-[13px] h-0.5 rounded-full bg-gradient-to-r from-[#00D6A0] to-[#00C8D7]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right Utility Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search games"
              className="flex h-10 items-center gap-2 rounded-[12px] border border-white/10 bg-[#101B2B]/90 px-3 text-xs text-[#A6B3C5] transition-colors hover:border-[#00C8D7]/45 hover:text-[#F4F7FA] cursor-pointer sm:w-48 lg:w-56 justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="h-4 w-4 text-[#00D6A0]" />
                <span className="hidden sm:inline">Search games...</span>
              </span>
              <kbd className="hidden md:inline rounded border border-white/10 bg-[#080D16] px-1.5 py-0.5 text-[10px] font-stats text-[#718096]">
                Ctrl K
              </kbd>
            </button>

            {room && (
              <Link
                href="/friends"
                className="hidden sm:inline-flex h-10 items-center gap-1.5 rounded-[12px] border border-[#00D6A0]/40 bg-[#00D6A0]/12 px-3 text-xs font-semibold font-stats text-[#00D6A0]"
              >
                <span className="h-2 w-2 rounded-full bg-[#00D6A0] animate-pulse" />
                <span>{room.roomCode}</span>
              </Link>
            )}

            {/* Discreet Controller-Plus Publishing Studio Icon */}
            <Link
              href="/studio"
              title="Publishing Studio"
              aria-label="Publishing Studio"
              className={cn(
                "relative flex h-10 w-10 items-center justify-center rounded-[12px] border transition-colors",
                pathname === "/studio"
                  ? "border-[#00D6A0]/50 bg-[#121E2E] text-[#00D6A0]"
                  : "border-white/10 bg-[#101B2B]/90 text-[#A6B3C5] hover:border-[#00C8D7]/45 hover:text-[#F4F7FA]"
              )}
            >
              <Gamepad2 className="h-4 w-4" />
              <Plus className="absolute right-1.5 top-1.5 h-2.5 w-2.5 stroke-[3] text-[#00D6A0]" />
            </Link>

            {/* Player Avatar Pill */}
            <button
              type="button"
              onClick={openWelcomeDialog}
              title={`Playing as ${displayVisitor} — click to change`}
              aria-label="Player name"
              className="inline-flex h-10 items-center gap-2 rounded-[12px] border border-white/10 bg-[#101B2B]/90 pl-1.5 pr-2.5 sm:pr-3 text-xs font-semibold text-[#F4F7FA] transition-colors hover:border-[#00D6A0]/45 cursor-pointer"
            >
              <span className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#246BFD] to-[#00D6A0] text-xs font-bold text-[#080D16] font-heading">
                {initial}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#080D16] bg-[#00D6A0]" />
              </span>
              <span className="hidden sm:inline max-w-[105px] truncate">
                {displayVisitor}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fixed Bottom Navigation — STRICTLY TWO DESTINATIONS: Home & Join Friends */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.08] bg-[#080D16]/92 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-16 max-w-md items-center justify-around px-3 gap-2">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex flex-1 min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-1 rounded-[12px] py-1.5 text-xs font-semibold transition-all",
                  item.active
                    ? "text-[#00D6A0]"
                    : "text-[#A6B3C5] hover:text-[#F4F7FA]"
                )}
              >
                {item.active && (
                  <span className="absolute top-0 h-0.5 w-12 rounded-full bg-gradient-to-r from-[#00D6A0] to-[#00C8D7] shadow-[0_0_12px_rgba(0,214,160,0.6)]" />
                )}
                <Icon className={cn("h-5 w-5", item.active && "drop-shadow-[0_0_8px_rgba(0,214,160,0.45)]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      <SearchOverlay
        open={searchOpen}
        onOpenChange={setSearchOpen}
        games={games}
      />
    </>
  );
}
