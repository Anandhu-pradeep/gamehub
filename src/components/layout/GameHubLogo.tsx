"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface GameHubLogoProps {
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function GameHubLogo({
  showTagline = false,
  size = "md",
  className,
}: GameHubLogoProps) {
  const iconBox =
    size === "sm"
      ? "h-8 w-8"
      : size === "lg"
        ? "h-11 w-11"
        : "h-9 w-9";

  const textSize =
    size === "sm"
      ? "text-base"
      : size === "lg"
        ? "text-xl"
        : "text-lg";

  return (
    <div className={cn("inline-flex items-center gap-2.5 shrink-0", className)}>
      {/* Split-Gradient Controller Icon (Sapphire -> Teal -> Emerald) */}
      <div
        className={cn(
          "relative flex items-center justify-center rounded-[12px] bg-[#101B2B]/90 border border-white/10 shadow-md shadow-[#00D6A0]/10 overflow-hidden",
          iconBox
        )}
      >
        <svg
          viewBox="0 0 40 40"
          className="h-[82%] w-[82%]"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient
              id="gamehub-controller-grad"
              x1="4"
              y1="8"
              x2="36"
              y2="32"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor="#246BFD" />
              <stop offset="52%" stopColor="#00C8D7" />
              <stop offset="100%" stopColor="#00D6A0" />
            </linearGradient>
          </defs>
          <path
            d="M11.6 11.5h16.8c3.9 0 6.8 3.2 7.4 7.7l.7 5.7c.4 2.9-2 5.2-4.6 4.4-1.5-.5-2.7-1.6-3.7-3.1-.7-1-1.6-1.5-2.8-1.5H14.6c-1.2 0-2.1.5-2.8 1.5-1 1.5-2.2 2.6-3.7 3.1-2.6.8-5-1.5-4.6-4.4l.7-5.7c.6-4.5 3.5-7.7 7.4-7.7Z"
            fill="url(#gamehub-controller-grad)"
          />
          {/* D-pad */}
          <rect x="10.2" y="16.2" width="2" height="5.6" rx="0.9" fill="#080D16" fillOpacity="0.85" />
          <rect x="8.4" y="18" width="5.6" height="2" rx="0.9" fill="#080D16" fillOpacity="0.85" />
          {/* Action Buttons */}
          <circle cx="28.2" cy="16.6" r="1.35" fill="#080D16" fillOpacity="0.85" />
          <circle cx="30.8" cy="19.1" r="1.35" fill="#080D16" fillOpacity="0.85" />
          <circle cx="25.6" cy="19.1" r="1.35" fill="#080D16" fillOpacity="0.85" />
          <circle cx="28.2" cy="21.6" r="1.35" fill="#080D16" fillOpacity="0.85" />
        </svg>
      </div>

      <div className="leading-none">
        <span
          className={cn(
            "font-heading font-bold tracking-tight text-[#F4F7FA]",
            textSize
          )}
        >
          Game
          <span className="text-[#00D6A0]">Hub</span>
        </span>
        {showTagline && (
          <span className="block text-[10px] font-medium text-[#A6B3C5] mt-0.5 tracking-wide">
            One place. Countless ways to play.
          </span>
        )}
      </div>
    </div>
  );
}
