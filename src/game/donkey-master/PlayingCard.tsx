"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  DonkeyCard,
  formatRankLabel,
  formatSuitSymbol,
} from "@/game/donkey-master/types";

interface PlayingCardProps {
  card: DonkeyCard;
  playable?: boolean;
  dimmed?: boolean;
  compact?: boolean;
  isNew?: boolean;
  onClick?: () => void;
  labelBelow?: string;
}

export function PlayingCard({
  card,
  playable = false,
  dimmed = false,
  compact = false,
  isNew = false,
  onClick,
  labelBelow,
}: PlayingCardProps) {
  const isRed = card.suit === "hearts" || card.suit === "diamonds";
  const rank = formatRankLabel(card.rank);
  const symbol = formatSuitSymbol(card.suit);
  const isAceSpades = card.id === "spades-14";

  const sizeClass = compact
    ? "w-10 h-14 sm:w-13 sm:h-[74px] lg:w-14 lg:h-20 rounded-lg"
    : "w-14 h-20 sm:w-16 sm:h-24 rounded-xl";

  const cardInner = (
    <div
      className={`relative flex flex-col justify-between bg-[#FAF8FF] border-2 select-none transition-all duration-150 ${sizeClass} ${
        isNew
          ? "border-rose-400 shadow-lg shadow-rose-500/35 ring-2 ring-rose-400/50"
          : playable
            ? "border-[#A855F7] shadow-lg shadow-[#A855F7]/30 ring-2 ring-[#A855F7]/40"
            : isAceSpades
              ? "border-[#C4A7FF]"
              : "border-[#CBD5E1]"
      } ${dimmed ? "opacity-45 grayscale-[35%]" : ""}`}
    >
      {isNew && (
        <span className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 rounded-full bg-rose-500 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider text-white shadow">
          New
        </span>
      )}

      {/* Top-left corner */}
      <div
        className={`flex flex-col items-center self-start pl-1.5 pt-1 leading-none font-black ${
          isRed ? "text-rose-600" : "text-slate-900"
        }`}
      >
        <span className={compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"}>
          {rank}
        </span>
        <span className={compact ? "text-[10px]" : "text-xs"}>{symbol}</span>
      </div>

      {/* Center Suit Pip */}
      <div
        className={`flex items-center justify-center leading-none ${
          isRed ? "text-rose-600" : "text-slate-900"
        }`}
      >
        <span
          className={`${
            compact ? "text-xl sm:text-2xl" : "text-2xl sm:text-3xl"
          } ${isAceSpades ? "drop-shadow-[0_0_6px_rgba(168,85,247,0.45)]" : ""}`}
        >
          {symbol}
        </span>
      </div>

      {/* Bottom-right inverted corner */}
      <div
        className={`flex flex-col items-center self-end pr-1.5 pb-1 leading-none font-black rotate-180 ${
          isRed ? "text-rose-600" : "text-slate-900"
        }`}
      >
        <span className={compact ? "text-xs sm:text-sm" : "text-sm sm:text-base"}>
          {rank}
        </span>
        <span className={compact ? "text-[10px]" : "text-xs"}>{symbol}</span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <motion.div
        layout
        initial={{ y: -28, scale: 0.78, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: -56, scale: 0.7, opacity: 0 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="flex flex-col items-center gap-1 shrink-0"
      >
        <motion.button
          type="button"
          disabled={!playable}
          whileHover={playable ? { y: -10, scale: 1.05 } : undefined}
          whileTap={playable ? { scale: 0.94 } : undefined}
          onClick={onClick}
          className={`text-left ${
            playable ? "cursor-pointer" : "cursor-not-allowed"
          }`}
        >
          {cardInner}
        </motion.button>
        {labelBelow && (
          <span className="max-w-[72px] truncate text-[10px] font-semibold text-[#A69BBE]">
            {labelBelow}
          </span>
        )}
      </motion.div>
    );
  }

  return (
    <motion.div
      layout
      initial={{ y: 38, scale: 0.72, opacity: 0, rotate: -6 }}
      animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
      exit={{ y: -28, scale: 0.5, opacity: 0, rotate: 10 }}
      transition={{ type: "spring", stiffness: 250, damping: 22 }}
      className="flex flex-col items-center gap-1 shrink-0"
    >
      {cardInner}
      {labelBelow && (
        <span className="max-w-[78px] truncate rounded bg-[#0B0718]/85 px-1.5 py-0.5 text-[10px] font-semibold text-[#F5F0FF]">
          {labelBelow}
        </span>
      )}
    </motion.div>
  );
}

export function CardBackFan({ count }: { count: number }) {
  const visible = Math.min(Math.max(count, 0), 5);
  if (visible === 0) return null;

  return (
    <div className="flex items-center -space-x-2.5 h-7">
      {Array.from({ length: visible }).map((_, i) => (
        <motion.div
          key={i}
          layout
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="h-6 w-4 rounded-[3px] border border-[#A855F7]/60 bg-gradient-to-br from-[#2E1A5B] to-[#110D20] shadow-sm flex items-center justify-center"
        >
          <span className="h-2 w-2 rounded-full bg-[#A855F7]/45" />
        </motion.div>
      ))}
    </div>
  );
}
