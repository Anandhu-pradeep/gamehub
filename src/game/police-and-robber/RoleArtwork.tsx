"use client";

import React from "react";
import { motion } from "framer-motion";
import { Eye, ShieldAlert, Crown, BadgeCheck, Coins, Swords, Hammer, HeartHandshake } from "lucide-react";
import { PAR_ROLES, ParRoleId } from "@/game/police-and-robber/types";

export function RoleIllustrationSvg({
  role,
  className = "w-28 h-28",
}: {
  role: ParRoleId;
  className?: string;
}) {
  switch (role) {
    case "king":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="King">
          {/* Royal Cape & Robe */}
          <path d="M22 118 C25 84, 40 76, 60 76 C80 76, 95 84, 98 118 Z" fill="#B45309" />
          <path d="M35 118 L43 79 H77 L85 118 Z" fill="#F59E0B" />
          <rect x="52" y="70" width="16" height="12" rx="5" fill="#D99B72" />
          {/* Head + Beard */}
          <circle cx="60" cy="51" r="19" fill="#E9BA94" />
          <path d="M42 54 C42 70, 50 77, 60 77 C70 77, 78 70, 78 54 C74 62, 67 65, 60 65 C53 65, 46 62, 42 54 Z" fill="#27272A" />
          <circle cx="53" cy="49" r="2.2" fill="#18181B" />
          <circle cx="67" cy="49" r="2.2" fill="#18181B" />
          {/* Royal Crown */}
          <path d="M40 36 L44 17 L53 26 L60 12 L67 26 L76 17 L80 36 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.5" />
          <circle cx="60" cy="27" r="2.8" fill="#EF4444" />
        </svg>
      );
    case "queen":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Queen">
          {/* Flowing Hair */}
          <path d="M34 52 C32 30, 44 22, 60 22 C76 22, 88 30, 86 52 L90 92 L30 92 Z" fill="#1E1B2E" />
          {/* Gown */}
          <path d="M26 118 C30 85, 42 77, 60 77 C78 77, 90 85, 94 118 Z" fill="#38BDF8" />
          <path d="M44 79 L60 100 L76 79 Z" fill="#FB923C" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#DFAA86" />
          {/* Face */}
          <circle cx="60" cy="51" r="18" fill="#F3C5A3" />
          <path d="M43 46 C46 35, 74 35, 77 46 C70 39, 50 39, 43 46 Z" fill="#1E1B2E" />
          <circle cx="53" cy="50" r="2.1" fill="#1E1B2E" />
          <circle cx="67" cy="50" r="2.1" fill="#1E1B2E" />
          <path d="M54 59 Q60 64 66 59" stroke="#BE123C" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* Tiara */}
          <path d="M45 34 L51 22 L60 28 L69 22 L75 34 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="60" cy="24" r="2.5" fill="#EC4899" />
        </svg>
      );
    case "minister":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Minister">
          {/* Advisor Robe */}
          <path d="M25 118 C28 85, 42 77, 60 77 C78 77, 92 85, 95 118 Z" fill="#F8FAFC" />
          <path d="M48 79 L78 118 H64 L40 86 Z" fill="#EA580C" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#D49B72" />
          {/* Face + Glasses + Mustache */}
          <circle cx="60" cy="52" r="18" fill="#E9BA94" />
          <circle cx="53" cy="51" r="4.5" stroke="#334155" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.3" />
          <circle cx="67" cy="51" r="4.5" stroke="#334155" strokeWidth="1.6" fill="#FFFFFF" fillOpacity="0.3" />
          <line x1="57.5" y1="51" x2="62.5" y2="51" stroke="#334155" strokeWidth="1.5" />
          <circle cx="53" cy="51" r="1.6" fill="#0F172A" />
          <circle cx="67" cy="51" r="1.6" fill="#0F172A" />
          <path d="M50 61 Q60 56 70 61 Q60 63 50 61 Z" fill="#64748B" />
          {/* Turban */}
          <path d="M38 42 C36 22, 50 15, 60 15 C70 15, 84 22, 82 42 C72 37, 48 37, 38 42 Z" fill="#F1F5F9" />
          <circle cx="60" cy="24" r="3.5" fill="#06B6D4" />
        </svg>
      );
    case "soldier":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Soldier">
          {/* Armor & Crimson Skirt */}
          <path d="M26 118 C29 85, 42 77, 60 77 C78 77, 91 85, 94 118 Z" fill="#94A3B8" />
          <path d="M36 96 H84 L88 118 H32 Z" fill="#B91C1C" />
          <rect x="46" y="77" width="28" height="22" rx="4" fill="#CBD5E1" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#C98B5E" />
          {/* Head + Thick Beard */}
          <circle cx="60" cy="52" r="18" fill="#D49B72" />
          <path d="M42 54 C42 71, 51 78, 60 78 C69 78, 78 71, 78 54 C74 62, 66 64, 60 64 C54 64, 46 62, 42 54 Z" fill="#18181B" />
          <circle cx="53" cy="49" r="2.1" fill="#18181B" />
          <circle cx="67" cy="49" r="2.1" fill="#18181B" />
          {/* Red Soldier Turban */}
          <path d="M38 42 C37 22, 50 16, 60 16 C70 16, 83 22, 82 42 C72 36, 48 36, 38 42 Z" fill="#DC2626" />
          <circle cx="71" cy="20" r="4.5" fill="#EF4444" />
        </svg>
      );
    case "worker":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Worker">
          <path d="M25 118 C29 85, 42 77, 60 77 C78 77, 91 85, 95 118 Z" fill="#78350F" />
          <rect x="46" y="80" width="28" height="38" fill="#D97706" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#C98B5E" />
          <circle cx="60" cy="52" r="18" fill="#E2A87C" />
          <circle cx="53" cy="50" r="2.1" fill="#18181B" />
          <circle cx="67" cy="50" r="2.1" fill="#18181B" />
          <path d="M53 60 Q60 65 67 60" stroke="#451A03" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Hard Cap / Headband */}
          <path d="M40 42 C41 25, 79 25, 80 42 Z" fill="#FACC15" />
          <rect x="37" y="40" width="46" height="6" rx="3" fill="#EAB308" />
        </svg>
      );
    case "beggar":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Beggar">
          <path d="M26 118 C30 86, 42 78, 60 78 C78 78, 90 86, 94 118 Z" fill="#475569" />
          <rect x="64" y="92" width="12" height="12" rx="2" fill="#64748B" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#AD7044" />
          <circle cx="60" cy="52" r="18" fill="#C98B5E" />
          <path d="M42 46 C42 30, 78 30, 78 46 C72 38, 48 38, 42 46 Z" fill="#334155" />
          <circle cx="53" cy="50" r="2.1" fill="#0F172A" />
          <circle cx="67" cy="50" r="2.1" fill="#0F172A" />
          <line x1="54" y1="62" x2="66" y2="62" stroke="#472B1A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case "police":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Police">
          <path d="M24 118 C28 85, 42 77, 60 77 C78 77, 92 85, 96 118 Z" fill="#1D4ED8" />
          <path d="M52 79 L60 95 L68 79 Z" fill="#1E3A8A" />
          {/* Badge on Chest */}
          <polygon points="73,90 76,96 82,97 77,101 78,107 73,104 68,107 69,101 64,97 70,96" fill="#FACC15" />
          <rect x="53" y="69" width="14" height="12" rx="5" fill="#D49B72" />
          <circle cx="60" cy="52" r="18" fill="#E9BA94" />
          <circle cx="53" cy="50" r="2.1" fill="#0F172A" />
          <circle cx="67" cy="50" r="2.1" fill="#0F172A" />
          <path d="M51 60 Q60 56 69 60" stroke="#1E293B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          {/* Police Peaked Cap */}
          <path d="M36 38 L42 20 H78 L84 38 Z" fill="#1E40AF" />
          <path d="M36 37 H84 L88 43 H32 Z" fill="#0F172A" />
          <circle cx="60" cy="29" r="3.5" fill="#FACC15" />
        </svg>
      );
    case "robber":
      return (
        <svg viewBox="0 0 120 120" className={className} aria-label="Robber">
          {/* Hooded Cloak */}
          <path d="M22 118 C26 83, 40 74, 60 74 C80 74, 94 83, 98 118 Z" fill="#451A1A" />
          <path d="M32 76 C28 40, 42 18, 60 18 C78 18, 92 40, 88 76 Z" fill="#991B1B" />
          {/* Face inside Hood */}
          <circle cx="60" cy="52" r="16" fill="#C98B5E" />
          {/* Domino Stealth Mask */}
          <path d="M44 46 H76 V55 C69 57, 63 54, 60 52 C57 54, 51 57, 44 55 Z" fill="#18181B" />
          <circle cx="53" cy="51" r="2" fill="#FFFFFF" />
          <circle cx="67" cy="51" r="2" fill="#FFFFFF" />
          <path d="M54 61 Q60 59 66 61" stroke="#3F1D11" strokeWidth="2" fill="none" strokeLinecap="round" />
        </svg>
      );
  }
}

function RoleBottomIcon({ role }: { role: ParRoleId }) {
  const cls = "h-4 w-4 shrink-0";
  switch (role) {
    case "king":
      return <Crown className={`${cls} text-amber-800`} />;
    case "queen":
      return <Crown className={`${cls} text-rose-700`} />;
    case "minister":
      return <Coins className={`${cls} text-cyan-800`} />;
    case "soldier":
      return <Swords className={`${cls} text-emerald-800`} />;
    case "worker":
      return <Hammer className={`${cls} text-amber-900`} />;
    case "beggar":
      return <HeartHandshake className={`${cls} text-slate-700`} />;
    case "police":
      return <BadgeCheck className={`${cls} text-blue-700`} />;
    case "robber":
      return <ShieldAlert className={`${cls} text-rose-800`} />;
  }
}

interface ParFlipRoleCardProps {
  flipped: boolean;
  role: ParRoleId;
  playerName: string;
  roundNumber: number;
}

export function ParFlipRoleCard({
  flipped,
  role,
  playerName,
  roundNumber,
}: ParFlipRoleCardProps) {
  const meta = PAR_ROLES[role];

  return (
    <div style={{ perspective: "1200px" }} className="w-full pointer-events-none">
      <motion.div
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 210, damping: 24 }}
        style={{ transformStyle: "preserve-3d" }}
        className="relative w-full h-[215px] sm:h-[290px] lg:h-[345px]"
      >
        {/* Front Face (Face-Down Card) */}
        <div
          style={{ backfaceVisibility: "hidden" }}
          className="absolute inset-0 flex flex-col justify-between rounded-[20px] border border-white/12 bg-gradient-to-br from-[#142638] via-[#101B2B] to-[#080D16] p-4 sm:p-5 text-center shadow-2xl"
        >
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-[#A6B3C5]">
            <span className="font-stats">Round {roundNumber}</span>
            <span className="font-semibold text-[#00D6A0]">
              Hover or Hold to Flip
            </span>
          </div>

          <div className="space-y-1.5 sm:space-y-2.5 my-auto">
            <h2 className="font-heading text-xl sm:text-2xl lg:text-3xl font-extrabold text-[#F4F7FA]">
              {playerName}
            </h2>
            <div className="mx-auto flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-[12px] border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#00D6A0]">
              <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-[#F4F7FA]">
              Secret Chit Assigned
            </p>
            <p className="hidden sm:block text-xs text-[#A6B3C5] max-w-xs mx-auto">
              Hover (desktop) or press &amp; hold (mobile) to peek at your role card privately.
            </p>
          </div>

          <div className="text-[10px] sm:text-[11px] text-[#718096]">
            Keep your role secret until the round resolves
          </div>
        </div>

        {/* Back Face (Illustrated Royal / Police / Robber Parchment Card) */}
        <div
          style={{
            backfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
          }}
          className={`absolute inset-0 flex flex-col justify-between rounded-2xl border-2 bg-gradient-to-b p-3.5 sm:p-5 text-center shadow-2xl ${meta.cardBg} ${meta.borderColor}`}
        >
          {/* Arched Parchment Top Ribbon Banner */}
          <div className="relative mx-auto w-44 sm:w-52">
            <div className="rounded-lg sm:rounded-xl border-2 border-[#C29B61] bg-gradient-to-b from-[#FCECC7] to-[#E6C687] px-3 py-1 sm:px-4 sm:py-1.5 shadow-md">
              <p className={`text-sm sm:text-lg font-black tracking-wide ${meta.ribbonText}`}>
                {meta.label}
              </p>
            </div>
          </div>

          {/* Center Character Artwork */}
          <div className="my-auto flex flex-col items-center justify-center">
            <RoleIllustrationSvg role={role} className="w-20 h-20 sm:w-28 sm:h-28 lg:w-32 lg:h-32 drop-shadow-xl" />
          </div>

          {/* Bottom Parchment Scroll Footer */}
          <div className="rounded-lg sm:rounded-xl border-2 border-[#C29B61] bg-gradient-to-b from-[#FCECC7] to-[#E8C98F] px-3 py-1.5 sm:px-3.5 sm:py-2 text-left shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <RoleBottomIcon role={role} />
                <span className="text-[11px] sm:text-xs font-black uppercase tracking-wide text-stone-900">
                  {meta.scoreDisplay}
                </span>
              </div>
              <span className="text-[10px] font-bold text-stone-700 truncate">
                {playerName}
              </span>
            </div>
            <p className="mt-0.5 text-[10px] sm:text-[11px] font-medium leading-tight text-stone-800 line-clamp-2">
              {meta.description}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

export function ParRoleRevealSurface({
  flipped,
  onFlipChange,
  ...cardProps
}: ParFlipRoleCardProps & {
  onFlipChange: (next: boolean) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      onContextMenu={(e) => e.preventDefault()}
      style={{ touchAction: "none", WebkitTouchCallout: "none" }}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") onFlipChange(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") onFlipChange(false);
      }}
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          onFlipChange(true);
        }
      }}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") {
          if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          onFlipChange(false);
        }
      }}
      onPointerCancel={(e) => {
        if (e.pointerType !== "mouse") onFlipChange(false);
      }}
      onLostPointerCapture={() => onFlipChange(false)}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onFlipChange(true);
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          onFlipChange(false);
        }
      }}
      className="select-none cursor-pointer outline-none"
    >
      <ParFlipRoleCard flipped={flipped} {...cardProps} />
    </div>
  );
}
