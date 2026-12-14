"use client";

import React from "react";
import {
  EyeColor,
  HairColor,
  PersonCharacter,
  SkinTone,
} from "@/game/find-the-person/characters";

const SKIN_PALETTE: Record<SkinTone, { base: string; shadow: string }> = {
  light: { base: "#FDE2D2", shadow: "#F4C4AE" },
  warm: { base: "#E9BA94", shadow: "#D49B72" },
  tan: { base: "#C98B5E", shadow: "#AD7044" },
  deep: { base: "#7B4A2D", shadow: "#5D351E" },
};

const HAIR_PALETTE: Record<HairColor, string> = {
  black: "#1C1926",
  brown: "#5A3825",
  blonde: "#E9BD54",
  red: "#C84B2A",
  gray: "#9CA3AF",
  purple: "#9333EA",
};

const EYE_PALETTE: Record<EyeColor, string> = {
  brown: "#4A2C18",
  blue: "#2563EB",
  green: "#16A34A",
  hazel: "#A16207",
};

export function CharacterAvatar({
  character,
  className = "w-full h-full",
}: {
  character: PersonCharacter;
  className?: string;
}) {
  const { attributes, bgAccent, shirtColor } = character;
  const skin = SKIN_PALETTE[attributes.skinTone];
  const hairFill = HAIR_PALETTE[attributes.hairColor];
  const eyeFill = EYE_PALETTE[attributes.eyeColor];

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={character.name}
    >
      {/* Card Backdrop */}
      <rect width="120" height="120" rx="14" fill={bgAccent} fillOpacity="0.28" />
      <circle cx="60" cy="56" r="44" fill={bgAccent} fillOpacity="0.22" />

      {/* Back Hair Layer for Long Hair */}
      {attributes.hairLength === "long" && (
        <path
          d="M28 52 C26 30, 42 20, 60 20 C78 20, 94 30, 92 52 L95 96 C95 102, 84 104, 78 96 L42 96 C36 104, 25 102, 25 96 Z"
          fill={hairFill}
        />
      )}

      {/* Shoulders & Shirt */}
      <path
        d="M20 120 C22 96, 38 89, 60 89 C82 89, 98 96, 100 120 Z"
        fill={shirtColor}
      />
      <rect x="51" y="79" width="18" height="16" rx="7" fill={skin.shadow} />

      {/* Ears */}
      <circle cx="33" cy="59" r="6.5" fill={skin.shadow} />
      <circle cx="87" cy="59" r="6.5" fill={skin.shadow} />

      {/* Earrings */}
      {attributes.earrings && (
        <g>
          <circle cx="32.5" cy="65.5" r="3" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="87.5" cy="65.5" r="3" fill="#FACC15" stroke="#FEF08A" strokeWidth="1" />
        </g>
      )}

      {/* Head */}
      <rect x="35" y="29" width="50" height="57" rx="24" fill={skin.base} />

      {/* Beard (lower jaw) */}
      {attributes.beard && (
        <path
          d="M35 58 C35 76, 46 88, 60 88 C74 88, 85 76, 85 58 L81 62 C78 73, 70 79, 60 79 C50 79, 42 73, 39 62 Z"
          fill={hairFill}
        />
      )}

      {/* Short or Bald Top Hair */}
      {attributes.hairLength === "bald" ? (
        <path
          d="M46 34 C51 31, 61 31, 66 34"
          stroke="#FFFFFF"
          strokeOpacity="0.35"
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      ) : attributes.hairLength === "short" ? (
        <path
          d="M34 50 C33 32, 45 23, 60 23 C75 23, 87 32, 86 50 C82 40, 74 37, 62 37 C49 37, 39 40, 34 50 Z"
          fill={hairFill}
        />
      ) : (
        <path
          d="M34 49 C34 31, 45 22, 60 22 C75 22, 86 31, 86 49 C80 39, 71 36, 60 39 C49 36, 40 39, 34 49 Z"
          fill={hairFill}
        />
      )}

      {/* Eyebrows */}
      <path
        d="M42 48 Q47 45 52 47.5"
        stroke={attributes.hairLength === "bald" ? "#2E243B" : hairFill}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M68 47.5 Q73 45 78 48"
        stroke={attributes.hairLength === "bald" ? "#2E243B" : hairFill}
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Eyes (sclera + colored iris + pupil) */}
      <circle cx="47" cy="55" r="4.8" fill="#FFFFFF" />
      <circle cx="73" cy="55" r="4.8" fill="#FFFFFF" />
      <circle cx="47" cy="55" r="3" fill={eyeFill} />
      <circle cx="73" cy="55" r="3" fill={eyeFill} />
      <circle cx="47" cy="55" r="1.4" fill="#110D20" />
      <circle cx="73" cy="55" r="1.4" fill="#110D20" />
      <circle cx="48.2" cy="53.8" r="0.8" fill="#FFFFFF" />
      <circle cx="74.2" cy="53.8" r="0.8" fill="#FFFFFF" />

      {/* Nose */}
      <path
        d="M60 55 L58 63 L62 63"
        stroke={skin.shadow}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Rosy Cheeks */}
      {attributes.rosyCheeks && (
        <g>
          <ellipse cx="42" cy="64" rx="4.5" ry="2.6" fill="#FB7185" fillOpacity="0.48" />
          <ellipse cx="78" cy="64" rx="4.5" ry="2.6" fill="#FB7185" fillOpacity="0.48" />
        </g>
      )}

      {/* Freckles */}
      {attributes.freckles && (
        <g fill="#9A5B32" fillOpacity="0.65">
          <circle cx="41" cy="62" r="0.9" />
          <circle cx="44" cy="64" r="0.9" />
          <circle cx="46" cy="61.5" r="0.9" />
          <circle cx="74" cy="61.5" r="0.9" />
          <circle cx="76" cy="64" r="0.9" />
          <circle cx="79" cy="62" r="0.9" />
        </g>
      )}

      {/* Mustache */}
      {attributes.mustache && (
        <path
          d="M47 68 C52 64, 57 65, 60 67.5 C63 65, 68 64, 73 68 C70 71, 63 70.5, 60 69.2 C57 70.5, 50 71, 47 68 Z"
          fill={hairFill}
        />
      )}

      {/* Mouth (Smile vs Neutral) */}
      {attributes.smiling ? (
        <path
          d="M52 72 Q60 79 68 72"
          stroke={attributes.beard ? "#F8FAFC" : "#4A2225"}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <line
          x1="53"
          y1="73.5"
          x2="67"
          y2="73.5"
          stroke={attributes.beard ? "#F8FAFC" : "#4A2225"}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      )}

      {/* Glasses */}
      {attributes.glasses && (
        <g stroke="#E2E8F0" strokeWidth="2.2" fill="#38BDF8" fillOpacity="0.16">
          <rect x="39" y="48.5" width="16" height="12.5" rx="3.5" />
          <rect x="65" y="48.5" width="16" height="12.5" rx="3.5" />
          <line x1="55" y1="54" x2="65" y2="54" fill="none" />
          <line x1="35" y1="53" x2="39" y2="53" fill="none" />
          <line x1="81" y1="53" x2="85" y2="53" fill="none" />
        </g>
      )}

      {/* Hats */}
      {attributes.hat && attributes.hatStyle === "cap" && (
        <g>
          <path d="M33 36 C34 21, 47 16, 60 16 C73 16, 86 21, 87 36 Z" fill="#EF4444" />
          <path d="M32 35 H94 C94 39, 86 41, 76 39 H32 Z" fill="#B91C1C" />
        </g>
      )}
      {attributes.hat && attributes.hatStyle === "beanie" && (
        <g>
          <path d="M33 36 C34 19, 46 14, 60 14 C74 14, 86 19, 87 36 Z" fill="#0EA5E9" />
          <rect x="32" y="32" width="56" height="8" rx="4" fill="#0284C7" />
          <circle cx="60" cy="12" r="4.5" fill="#38BDF8" />
        </g>
      )}
      {attributes.hat && attributes.hatStyle === "beret" && (
        <g>
          <path d="M29 34 C30 18, 48 14, 68 18 C84 21, 89 29, 86 36 Z" fill="#EC4899" />
          <line x1="59" y1="15" x2="61" y2="11" stroke="#BE185D" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      {attributes.hat && attributes.hatStyle === "crown" && (
        <path
          d="M36 33 L40 16 L51 25 L60 13 L69 25 L80 16 L84 33 Z"
          fill="#FACC15"
          stroke="#CA8A04"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}
