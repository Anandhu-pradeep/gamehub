"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVisitor } from "@/components/providers/VisitorProvider";

interface HeroBannerProps {
  onExploreClick?: () => void;
  totalGames?: number;
}

export function HeroBanner({ onExploreClick, totalGames = 0 }: HeroBannerProps) {
  const { visitorName, previousSavedName, isReturningVisitor } = useVisitor();
  const activeName = visitorName || previousSavedName || "Player";

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-br from-[#121E2E]/95 via-[#0D1523]/95 to-[#101B2B]/95 p-6 sm:p-8 lg:p-10 shadow-2xl shadow-black/50 backdrop-blur-xl"
    >
      {/* Decorative Ambient Lighting */}
      <div className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-[#246BFD]/22 blur-3xl" />
      <div className="pointer-events-none absolute -left-12 -bottom-16 h-56 w-56 rounded-full bg-[#00D6A0]/14 blur-3xl" />

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-8">
        {/* Left: Copy + Actions */}
        <div className="lg:col-span-7 space-y-4 sm:space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#142638]/80 px-3 py-1 text-xs font-medium text-[#A6B3C5]">
            <span className="h-2 w-2 rounded-full bg-[#00D6A0]" />
            <span>
              {isReturningVisitor
                ? `Welcome back, ${activeName}`
                : `Welcome to GameHub, ${activeName}`}
            </span>
          </div>

          <div className="space-y-2.5">
            <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[#F4F7FA] leading-[1.12]">
              Play Together,{" "}
              <span className="bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#70F0C4] bg-clip-text text-transparent">
                Have Fun!
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#A6B3C5] max-w-xl leading-relaxed">
              Discover amazing games and play with your friends.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {onExploreClick ? (
              <Button size="lg" onClick={onExploreClick} className="gap-2 px-6">
                <Play className="h-4 w-4 fill-current" />
                <span>Explore Games</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button size="lg" asChild className="gap-2 px-6">
                <Link href="/#explore-games">
                  <Play className="h-4 w-4 fill-current" />
                  <span>Explore Games</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            )}

            <Button variant="secondary" size="lg" asChild className="gap-2">
              <Link href="/friends">
                <Users className="h-4 w-4 text-[#00D6A0]" />
                <span>Join Friends</span>
              </Link>
            </Button>

            {totalGames > 0 && (
              <span className="hidden sm:inline-flex items-center rounded-[12px] border border-white/[0.08] bg-[#080D16]/60 px-3 py-2 text-xs font-stats font-semibold text-[#A6B3C5]">
                <span className="text-[#00D6A0] mr-1">{totalGames}</span> playable titles
              </span>
            )}
          </div>
        </div>

        {/* Right: Clean Futuristic Controller Illustration */}
        <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
          <div className="relative flex items-center justify-center w-full max-w-[260px] sm:max-w-[300px] aspect-[4/3]">
            <div className="absolute inset-4 rounded-full bg-gradient-to-tr from-[#00D6A0]/20 via-[#00C8D7]/18 to-[#246BFD]/25 blur-2xl" />
            <svg
              viewBox="0 0 280 200"
              className="relative w-full h-full drop-shadow-[0_18px_36px_rgba(0,0,0,0.65)]"
              fill="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="hero-pad-body" x1="25" y1="35" x2="255" y2="170" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#1B2A42" />
                  <stop offset="55%" stopColor="#101B2B" />
                  <stop offset="100%" stopColor="#0D2235" />
                </linearGradient>
                <linearGradient id="hero-pad-rim" x1="30" y1="40" x2="250" y2="165" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#246BFD" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#00C8D7" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#00D6A0" stopOpacity="0.85" />
                </linearGradient>
              </defs>

              {/* Subtle orbital ring */}
              <ellipse
                cx="140"
                cy="104"
                rx="118"
                ry="48"
                transform="rotate(-10 140 104)"
                stroke="url(#hero-pad-rim)"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />

              {/* Gamepad body */}
              <path
                d="M78 52h124c28 0 49 23 54 55l5 39c3 21-14 36-33 30-11-4-20-12-27-23-5-8-12-12-21-12h-80c-9 0-16 4-21 12-7 11-16 19-27 23-19 6-36-9-33-30l5-39c5-32 26-55 54-55Z"
                fill="url(#hero-pad-body)"
                stroke="url(#hero-pad-rim)"
                strokeWidth="2.5"
              />

              {/* Center Touchpad Accent */}
              <rect
                x="110"
                y="62"
                width="60"
                height="26"
                rx="8"
                fill="#080D16"
                fillOpacity="0.75"
                stroke="#00C8D7"
                strokeOpacity="0.35"
              />
              <circle cx="140" cy="75" r="4" fill="#00D6A0" />

              {/* Left D-Pad */}
              <rect x="69" y="80" width="12" height="36" rx="4" fill="#246BFD" />
              <rect x="57" y="92" width="36" height="12" rx="4" fill="#246BFD" />

              {/* Analog Sticks */}
              <circle cx="108" cy="122" r="14" fill="#080D16" stroke="#246BFD" strokeOpacity="0.65" strokeWidth="2.5" />
              <circle cx="108" cy="122" r="7" fill="#142638" />
              <circle cx="172" cy="122" r="14" fill="#080D16" stroke="#00D6A0" strokeOpacity="0.65" strokeWidth="2.5" />
              <circle cx="172" cy="122" r="7" fill="#142638" />

              {/* Right Action Buttons */}
              <circle cx="204" cy="83" r="6" fill="#00D6A0" />
              <circle cx="220" cy="98" r="6" fill="#00C8D7" />
              <circle cx="188" cy="98" r="6" fill="#246BFD" />
              <circle cx="204" cy="113" r="6" fill="#70F0C4" />
            </svg>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
