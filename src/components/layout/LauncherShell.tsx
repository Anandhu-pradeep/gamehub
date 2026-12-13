"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Compass,
  Clock,
  LayoutGrid,
  Layers,
  Users,
  Search,
  X,
  Plus,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { DashboardSection } from "@/components/layout/Header";

interface LauncherShellProps {
  children: React.ReactNode;
  activeSection?: DashboardSection;
  onSelectSection?: (section: DashboardSection) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onOpenFriends: () => void;
  onOpenStudio: () => void;
}

export function LauncherShell({
  children,
  activeSection = "all",
  onSelectSection,
  searchQuery = "",
  onSearchChange,
  onOpenFriends,
  onOpenStudio,
}: LauncherShellProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { visitorName, previousSavedName, isReturningVisitor, openWelcomeDialog } =
    useVisitor();
  const { room } = useMultiplayer();
  const [mobileOpen, setMobileOpen] = useState(false);

  const displayVisitor = visitorName || previousSavedName || "Player";

  const primaryNav: Array<{
    id: DashboardSection;
    label: string;
    icon: React.ReactNode;
    href: string;
  }> = [
    {
      id: "discover",
      label: "Discover",
      icon: <Compass className="h-4 w-4" />,
      href: "/#discover",
    },
    {
      id: "recent",
      label: "Recently Played",
      icon: <Clock className="h-4 w-4" />,
      href: "/#recently-played",
    },
    {
      id: "all",
      label: "All Games",
      icon: <LayoutGrid className="h-4 w-4" />,
      href: "/#all-games",
    },
    {
      id: "categories",
      label: "Categories",
      icon: <Layers className="h-4 w-4" />,
      href: "/#categories",
    },
  ];

  const handleNav = (item: (typeof primaryNav)[number]) => {
    setMobileOpen(false);
    if (isHome && onSelectSection) {
      onSelectSection(item.id);
    }
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#12151B] border-r border-white/[0.07] px-3 py-5">
      <div className="space-y-6">
        {/* Brand */}
        <Link
          href="/"
          onClick={() => {
            setMobileOpen(false);
            if (isHome) onSelectSection?.("discover");
          }}
          className="flex items-center gap-2.5 px-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#E11D48] text-white">
            <Gamepad2 className="h-4 w-4" />
          </span>
          <span className="text-[15px] font-bold tracking-tight text-[#F1F5F9]">
            GAMEHUB
          </span>
        </Link>

        {/* Library Navigation */}
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-medium text-[#8E98A8]/70">
            Menu
          </p>
          <nav className="space-y-0.5">
            {primaryNav.map((item) => {
              const isActive = isHome && activeSection === item.id;
              return isHome && onSelectSection ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer",
                    isActive
                      ? "bg-[#1A1E26] text-[#F1F5F9]"
                      : "text-[#8E98A8] hover:bg-white/[0.04] hover:text-[#F1F5F9]"
                  )}
                >
                  <span className={isActive ? "text-[#38BDF8]" : "text-[#8E98A8]"}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </button>
              ) : (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[#8E98A8] transition-colors hover:bg-white/[0.04] hover:text-[#F1F5F9]"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Rooms */}
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[11px] font-medium text-[#8E98A8]/70">
            Multiplayer
          </p>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenFriends();
            }}
            className={cn(
              "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors cursor-pointer",
              room
                ? "bg-[#38BDF8]/12 text-[#7DD3FC]"
                : "text-[#8E98A8] hover:bg-white/[0.04] hover:text-[#F1F5F9]"
            )}
          >
            <span className="flex items-center gap-3">
              <Users className="h-4 w-4 text-[#38BDF8]" />
              <span>Play With Friends</span>
            </span>
            {room && (
              <span className="font-mono text-[11px] font-semibold">
                {room.roomCode}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Session & Subtle Studio Icon */}
      <div className="flex items-center gap-2 border-t border-white/[0.07] pt-3.5 px-1">
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            openWelcomeDialog();
          }}
          title="Change visitor name"
          className="flex flex-1 min-w-0 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.04] cursor-pointer"
        >
          <span className="h-2 w-2 rounded-full bg-[#10B981] shrink-0" />
          <span className="truncate text-xs font-medium text-[#F1F5F9]">
            {displayVisitor}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onOpenStudio();
          }}
          title="Game Publishing Studio"
          aria-label="Game Publishing Studio"
          className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#8E98A8] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9] cursor-pointer"
        >
          <Gamepad2 className="h-4 w-4" />
          <Plus className="absolute right-1 top-1 h-2 w-2 stroke-[3] text-[#E11D48]" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#0B0D11] text-[#F1F5F9]">
      <aside className="hidden lg:block w-56 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-60 max-w-[80vw] h-full">
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0D11]/90 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-7">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-[#8E98A8] hover:bg-white/[0.06] hover:text-[#F1F5F9] cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>

              <p className="hidden sm:block truncate text-sm font-medium text-[#8E98A8]">
                {isReturningVisitor ? "Welcome back," : "Welcome,"}{" "}
                <span className="font-semibold text-[#F1F5F9]">
                  {displayVisitor}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-1 justify-end max-w-md">
              {onSearchChange && (
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#8E98A8]" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search games, developers..."
                    aria-label="Search games"
                    className="h-8.5 bg-[#12151B] border-white/[0.08] pl-8.5 pr-8 text-xs focus-visible:border-[#38BDF8]/60 focus-visible:ring-0"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => onSearchChange("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E98A8] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={onOpenFriends}
                className={cn(
                  "flex h-8.5 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer shrink-0",
                  room
                    ? "border-[#38BDF8]/40 bg-[#38BDF8]/12 text-[#7DD3FC]"
                    : "border-white/[0.08] bg-[#12151B] text-[#F1F5F9] hover:bg-[#1A1E26]"
                )}
              >
                <Users className="h-3.5 w-3.5 text-[#38BDF8]" />
                <span className="hidden md:inline">
                  {room ? `Room ${room.roomCode}` : "Play With Friends"}
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenStudio}
                title="Game Publishing Studio"
                aria-label="Game Publishing Studio"
                className="relative flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#12151B] text-[#8E98A8] transition-colors hover:bg-[#1A1E26] hover:text-[#F1F5F9] cursor-pointer"
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <Plus className="absolute right-1 top-1 h-2 w-2 stroke-[3] text-[#E11D48]" />
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}
