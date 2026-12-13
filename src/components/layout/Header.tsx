"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gamepad2,
  Search,
  X,
  Users,
  Clock,
  LayoutGrid,
  Compass,
  Layers,
  Plus,
  Menu,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useVisitor } from "@/components/providers/VisitorProvider";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";

export type DashboardSection = "discover" | "recent" | "all" | "categories";

interface HeaderProps {
  activeSection?: DashboardSection;
  onSelectSection?: (section: DashboardSection) => void;
  searchQuery?: string;
  onSearchChange?: (value: string) => void;
  onOpenFriends: () => void;
  onOpenStudio: () => void;
}

export function Header({
  activeSection = "discover",
  onSelectSection,
  searchQuery = "",
  onSearchChange,
  onOpenFriends,
  onOpenStudio,
}: HeaderProps) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { visitorName, previousSavedName, openWelcomeDialog } = useVisitor();
  const { room } = useMultiplayer();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const displayVisitor = visitorName || previousSavedName || "Guest";

  const navItems: Array<{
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

  const handleNavClick = (item: (typeof navItems)[number]) => {
    setMobileMenuOpen(false);
    if (isHome && onSelectSection) {
      onSelectSection(item.id);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#232833] bg-[#0B0D11]/92 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand + Primary Nav */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 group shrink-0"
            onClick={() => isHome && onSelectSection?.("discover")}
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E11D48] text-white shadow-md shadow-[#E11D48]/25 transition-transform group-hover:scale-105">
              <Gamepad2 className="h-5 w-5" />
            </div>
            <div className="leading-none">
              <span className="text-lg font-black tracking-tight text-[#F1F5F9]">
                GAME<span className="text-[#E11D48]">HUB</span>
              </span>
              <span className="hidden sm:block text-[10px] font-medium tracking-widest uppercase text-[#8E98A8]">
                Launcher
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive = isHome && activeSection === item.id;
              return isHome && onSelectSection ? (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={cn(
                    "relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer",
                    isActive
                      ? "bg-[#12151B] text-[#F1F5F9]"
                      : "text-[#8E98A8] hover:bg-[#12151B]/60 hover:text-[#F1F5F9]"
                  )}
                >
                  <span className={isActive ? "text-[#E11D48]" : ""}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-[13px] h-0.5 rounded-full bg-[#E11D48]" />
                  )}
                </button>
              ) : (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold text-[#8E98A8] transition-colors hover:bg-[#12151B]/60 hover:text-[#F1F5F9]"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Utility Cluster */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Desktop Search */}
          {onSearchChange && (
            <div className="hidden md:flex items-center relative w-56 lg:w-64">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#8E98A8]" />
              <Input
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search games, authors..."
                aria-label="Search games"
                className="h-9 bg-[#12151B] pl-9 pr-8 text-xs border-[#232833]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-2 rounded p-0.5 text-[#8E98A8] hover:text-[#F1F5F9] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Mobile Search Toggle */}
          {onSearchChange && (
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#232833] bg-[#12151B] text-[#8E98A8] hover:text-[#F1F5F9] cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {/* Play With Friends Entry */}
          <button
            type="button"
            onClick={onOpenFriends}
            className={cn(
              "flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-all cursor-pointer",
              room
                ? "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8] hover:bg-[#38BDF8]/25"
                : "border-[#232833] bg-[#12151B] text-[#F1F5F9] hover:border-[#38BDF8]/60 hover:bg-[#21262B]"
            )}
          >
            <Users className="h-4 w-4 text-[#38BDF8]" />
            <span className="hidden sm:inline">
              {room ? `Room ${room.roomCode}` : "Play With Friends"}
            </span>
          </button>

          {/* Subtle Controller-Plus Icon for Game Publishing Studio */}
          <button
            type="button"
            onClick={onOpenStudio}
            title="Game Publishing Studio"
            aria-label="Game Publishing Studio"
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#232833] bg-[#12151B] text-[#8E98A8] transition-colors hover:border-[#E11D48]/60 hover:text-[#F1F5F9] cursor-pointer"
          >
            <Gamepad2 className="h-4 w-4" />
            <Plus className="absolute right-1 top-1 h-2.5 w-2.5 stroke-[3] text-[#E11D48]" />
          </button>

          {/* Visitor Name Pill */}
          <button
            type="button"
            onClick={openWelcomeDialog}
            title="Change visitor name"
            className="hidden sm:flex h-9 items-center gap-2 rounded-lg border border-[#232833] bg-[#12151B] px-3 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[#3A4148] cursor-pointer"
          >
            <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
            <span className="max-w-[110px] truncate">{displayVisitor}</span>
          </button>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-[#232833] bg-[#12151B] text-[#8E98A8] hover:text-[#F1F5F9] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Search Bar */}
      {searchOpen && onSearchChange && (
        <div className="border-t border-[#232833] bg-[#0B0D11] px-4 py-2.5 md:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#8E98A8]" />
            <Input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by title, author, category..."
              className="h-9 bg-[#12151B] pl-9 pr-8 text-sm"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8E98A8] hover:text-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-[#232833] bg-[#0B0D11] px-4 py-3 lg:hidden space-y-1.5">
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-[#232833]">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openWelcomeDialog();
              }}
              className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]"
            >
              <span className="h-2 w-2 rounded-full bg-[#38BDF8]" />
              <span>Player: {displayVisitor}</span>
            </button>
            <span className="text-[11px] text-[#8E98A8]">Tap to switch</span>
          </div>
          {navItems.map((item) => {
            const isActive = isHome && activeSection === item.id;
            return isHome && onSelectSection ? (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors",
                  isActive
                    ? "bg-[#12151B] text-[#F1F5F9] border-l-2 border-[#E11D48]"
                    : "text-[#8E98A8] hover:bg-[#12151B]/60 hover:text-[#F1F5F9]"
                )}
              >
                <span className={isActive ? "text-[#E11D48]" : ""}>{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ) : (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#8E98A8] hover:bg-[#12151B]/60 hover:text-[#F1F5F9]"
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
}
