"use client";

import React from "react";
import Link from "next/link";
import {
  Sword,
  Compass,
  Gauge,
  Puzzle,
  Brain,
  Zap,
  Coffee,
  Users,
} from "lucide-react";
import { Game } from "@/data/games";

const CATEGORY_CARDS = [
  {
    name: "Action",
    href: "/games?category=Action",
    icon: Sword,
    subtitle: "High-stakes combat & reflexes",
    gradient: "from-[#142638] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Adventure",
    href: "/games?category=Adventure",
    icon: Compass,
    subtitle: "Atmospheric worlds & quests",
    gradient: "from-[#12263A] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Racing",
    href: "/games?category=Racing",
    icon: Gauge,
    subtitle: "Midnight circuits & drift",
    gradient: "from-[#0E2434] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Puzzle",
    href: "/games?category=Puzzle",
    icon: Puzzle,
    subtitle: "Optics & spatial logic",
    gradient: "from-[#122238] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Strategy",
    href: "/games?category=Strategy",
    icon: Brain,
    subtitle: "Tactical & social deduction",
    gradient: "from-[#0F2730] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Arcade",
    href: "/games?category=Arcade",
    icon: Zap,
    subtitle: "Fast reflexes & precision",
    gradient: "from-[#102935] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Casual",
    href: "/games?category=Casual",
    icon: Coffee,
    subtitle: "Instant drop-in sessions",
    gradient: "from-[#112432] via-[#101B2B] to-[#080D16]",
  },
  {
    name: "Multiplayer",
    href: "/games?multiplayer=1",
    icon: Users,
    subtitle: "Private rooms with friends",
    gradient: "from-[#0D2C2B] via-[#101B2B] to-[#080D16]",
  },
];

export function CategoryCards({ games }: { games: Game[] }) {
  return (
    <section id="categories" className="space-y-4 scroll-mt-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="h-5 w-1 rounded-full bg-[#00C8D7]" />
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-[#F4F7FA]">
              Browse by Category
            </h2>
            <p className="text-xs text-[#A6B3C5]">
              Jump into curated genres across GameHub
            </p>
          </div>
        </div>
        <Link
          href="/games"
          className="text-xs font-semibold text-[#00D6A0] hover:text-[#70F0C4]"
        >
          View Catalogue
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {CATEGORY_CARDS.map((item) => {
          const Icon = item.icon;
          const matching =
            item.name === "Multiplayer"
              ? games.filter((g) => g.multiplayerSupport)
              : games.filter((g) => g.category === item.name);
          const count = matching.length;
          const coverImage = matching[0]?.thumbnailUrl;

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`group relative aspect-[16/10] overflow-hidden rounded-[18px] border border-white/10 bg-gradient-to-br ${item.gradient} transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00D6A0]/50`}
            >
              {coverImage && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-45 transition-all duration-500 group-hover:scale-105 group-hover:opacity-65"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#080D16]/95 via-[#080D16]/60 to-transparent" />
                </>
              )}

              <div className="relative z-10 flex h-full flex-col justify-between p-3.5 sm:p-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-white/10 bg-[#0D1523]/90 text-[#00D6A0] backdrop-blur-sm">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="rounded-full border border-white/10 bg-[#080D16]/85 px-2.5 py-0.5 text-[10px] font-stats font-semibold text-[#A6B3C5]">
                    {count} {count === 1 ? "game" : "games"}
                  </span>
                </div>

                <div>
                  <p className="font-heading text-sm sm:text-base font-bold text-[#F4F7FA] group-hover:text-[#00D6A0] transition-colors">
                    {item.name}
                  </p>
                  <p className="line-clamp-1 text-[11px] text-[#A6B3C5]">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
