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
    subtitle: "High-stakes combat & stealth",
    gradient: "from-[#2A143D] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Adventure",
    href: "/games?category=Adventure",
    icon: Compass,
    subtitle: "Atmospheric worlds & lore",
    gradient: "from-[#1E163B] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Racing",
    href: "/games?category=Racing",
    icon: Gauge,
    subtitle: "Midnight circuits & drift",
    gradient: "from-[#2E1335] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Puzzle",
    href: "/games?category=Puzzle",
    icon: Puzzle,
    subtitle: "Optics & spatial logic",
    gradient: "from-[#1A1C3E] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Strategy",
    href: "/games?category=Strategy",
    icon: Brain,
    subtitle: "Tactical head-to-head play",
    gradient: "from-[#281542] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Arcade",
    href: "/games?category=Arcade",
    icon: Zap,
    subtitle: "Fast reflexes & precision",
    gradient: "from-[#2B1438] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Casual",
    href: "/games?category=Casual",
    icon: Coffee,
    subtitle: "Instant drop-in sessions",
    gradient: "from-[#22173F] via-[#17102B] to-[#0B0718]",
  },
  {
    name: "Multiplayer",
    href: "/games?multiplayer=1",
    icon: Users,
    subtitle: "Rooms up to 6 players",
    gradient: "from-[#17283A] via-[#17102B] to-[#0B0718]",
  },
];

export function CategoryCards({ games }: { games: Game[] }) {
  return (
    <section id="categories" className="space-y-4 scroll-mt-24">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-[#F5F0FF]">
            Popular Categories
          </h2>
          <p className="text-xs text-[#A69BBE]">
            Explore curated collections across every genre
          </p>
        </div>
        <Link
          href="/games"
          className="text-xs font-semibold text-[#C4A7FF] hover:text-[#F5F0FF]"
        >
          View Catalogue
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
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
              className={`group relative aspect-[16/10] overflow-hidden rounded-xl border border-[#302442] bg-gradient-to-br ${item.gradient} transition-all duration-200 hover:-translate-y-0.5 hover:border-[#A855F7]/80`}
            >
              {coverImage && (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={coverImage}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover opacity-55 transition-all duration-500 group-hover:scale-105 group-hover:opacity-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0B0718] via-[#0B0718]/60 to-[#17102B]/40" />
                </>
              )}

              <div className="absolute inset-0 flex flex-col justify-between p-3.5 sm:p-4">
                <div className="flex items-center justify-between">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#302442] bg-[#110D20]/85 text-[#C4A7FF] backdrop-blur-md group-hover:border-[#A855F7]/60 group-hover:text-[#F5F0FF]">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="rounded-md bg-[#110D20]/80 px-2 py-0.5 text-[10px] font-semibold text-[#A69BBE] border border-[#302442]">
                    {count} {count === 1 ? "title" : "titles"}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[#F5F0FF]">
                    {item.name}
                  </h3>
                  <p className="text-[11px] text-[#A69BBE] line-clamp-1">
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
