"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Search,
  Plus,
  Users,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Game } from "@/data/games";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { SearchOverlay } from "@/components/search/SearchOverlay";

interface NavbarProps {
  games?: Game[];
}

export function Navbar({ games = [] }: NavbarProps) {
  const pathname = usePathname();
  const { visitorName, previousSavedName, openWelcomeDialog } = useVisitor();
  const { room } = useMultiplayer();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const displayVisitor = visitorName || previousSavedName || "Player";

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

  const navItems = [
    { label: "Discover", href: "/", active: pathname === "/" },
    {
      label: "Recently Played",
      href: "/recently-played",
      active: pathname === "/recently-played",
    },
    {
      label: "All Games",
      href: "/games",
      active: pathname === "/games" || pathname.startsWith("/games/"),
    },
    { label: "Categories", href: "/#categories", active: false },
    {
      label: "Play With Friends",
      href: "/friends",
      active: pathname === "/friends",
    },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#302442] bg-[#110D20]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Logo + Nav */}
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#8B5CF6] text-[#F5F0FF] shadow-md shadow-[#A855F7]/25 transition-transform group-hover:scale-105">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div className="leading-none">
                <span className="text-base font-black tracking-tight text-[#F5F0FF]">
                  GAMEHUB
                </span>
                <span className="hidden sm:block text-[9px] font-bold tracking-[0.2em] text-[#C4A7FF] mt-0.5">
                  PLAY YOUR WAY.
                </span>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                    item.active
                      ? "bg-[#21183A] text-[#F5F0FF]"
                      : "text-[#A69BBE] hover:bg-[#17102B] hover:text-[#F5F0FF]"
                  )}
                >
                  <span>{item.label}</span>
                  {item.active && (
                    <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-[#A855F7]" />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          {/* Right: Search, Room indicator, Subtle Controller-Plus Studio, Visitor */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-[#302442] bg-[#17102B] px-3 text-xs text-[#A69BBE] transition-colors hover:border-[#8B5CF6]/60 hover:text-[#F5F0FF] cursor-pointer sm:w-52 lg:w-60 justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-[#A855F7]" />
                <span className="hidden sm:inline">Search games...</span>
              </span>
              <kbd className="hidden md:inline rounded border border-[#302442] bg-[#0B0718] px-1.5 py-0.5 text-[10px] text-[#716783]">
                Ctrl K
              </kbd>
            </button>

            {room && (
              <Link
                href="/friends"
                className="hidden sm:flex h-9 items-center gap-1.5 rounded-lg border border-[#35C98A]/40 bg-[#35C98A]/10 px-2.5 text-xs font-semibold text-[#35C98A]"
              >
                <Users className="h-3.5 w-3.5" />
                <span>{room.roomCode}</span>
              </Link>
            )}

            {/* Discreet Controller-Plus Publishing Studio Icon */}
            <Link
              href="/studio"
              title="Publishing Studio"
              aria-label="Publishing Studio"
              className={cn(
                "relative flex h-9 w-9 items-center justify-center rounded-lg border transition-colors",
                pathname === "/studio"
                  ? "border-[#A855F7] bg-[#21183A] text-[#F5F0FF]"
                  : "border-[#302442] bg-[#17102B] text-[#A69BBE] hover:border-[#A855F7]/60 hover:text-[#F5F0FF]"
              )}
            >
              <Gamepad2 className="h-4 w-4" />
              <Plus className="absolute right-1 top-1 h-2.5 w-2.5 stroke-[3] text-[#A855F7]" />
            </Link>

            <button
              type="button"
              onClick={openWelcomeDialog}
              title="Change player name"
              className="hidden sm:flex h-9 items-center gap-2 rounded-lg border border-[#302442] bg-[#17102B] px-3 text-xs font-semibold text-[#F5F0FF] transition-colors hover:border-[#8B5CF6]/50 cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-[#35C98A]" />
              <span className="max-w-[110px] truncate">{displayVisitor}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#302442] bg-[#17102B] text-[#A69BBE] hover:text-[#F5F0FF] cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="border-t border-[#302442] bg-[#110D20] px-4 py-3 lg:hidden space-y-1.5">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openWelcomeDialog();
              }}
              className="flex w-full items-center justify-between rounded-lg border border-[#302442] bg-[#17102B] px-3 py-2 mb-2 text-xs font-semibold text-[#F5F0FF]"
            >
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#35C98A]" />
                <span>{displayVisitor}</span>
              </span>
              <span className="text-[#A69BBE]">Switch name</span>
            </button>

            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "block rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  item.active
                    ? "bg-[#21183A] text-[#F5F0FF] border-l-2 border-[#A855F7]"
                    : "text-[#A69BBE] hover:bg-[#17102B] hover:text-[#F5F0FF]"
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>

      <SearchOverlay open={searchOpen} onOpenChange={setSearchOpen} games={games} />
    </>
  );
}
