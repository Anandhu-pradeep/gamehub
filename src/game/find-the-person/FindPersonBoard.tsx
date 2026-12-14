"use client";

import React from "react";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  Target,
  X,
} from "lucide-react";
import {
  PersonCharacter,
  getCharacterById,
} from "@/game/find-the-person/characters";
import { CharacterAvatar } from "@/game/find-the-person/CharacterAvatar";

interface FindPersonBoardProps {
  mode: "selecting" | "playing";
  characters: PersonCharacter[];
  myCharacterId: string | null;
  pendingSelectId?: string | null;
  eliminatedIds: string[];
  canEliminate: boolean;
  canGuess: boolean;
  guessMode: boolean;
  canUndo: boolean;
  hideSecretCard: boolean;
  onToggleHideSecret: () => void;
  onSelectForSetup?: (charId: string) => void;
  onToggleEliminate: (charId: string) => void;
  onShuffleBoard?: () => void;
  onUndoElimination: () => void;
  onToggleGuessMode: () => void;
  onPickGuess: (char: PersonCharacter) => void;
}

export function FindPersonBoard({
  mode,
  characters,
  myCharacterId,
  pendingSelectId,
  eliminatedIds,
  canEliminate,
  canGuess,
  guessMode,
  canUndo,
  hideSecretCard,
  onToggleHideSecret,
  onSelectForSetup,
  onToggleEliminate,
  onShuffleBoard,
  onUndoElimination,
  onToggleGuessMode,
  onPickGuess,
}: FindPersonBoardProps) {
  const eliminatedSet = new Set(eliminatedIds);
  const myCharacter = myCharacterId ? getCharacterById(myCharacterId) : null;

  const activeCount = characters.length - eliminatedSet.size;

  const gridClass =
    mode === "selecting"
      ? "grid-cols-4 grid-rows-6 sm:grid-cols-6 sm:grid-rows-4 lg:grid-cols-8 lg:grid-rows-3"
      : "grid-cols-4 grid-rows-6 sm:grid-cols-6 sm:grid-rows-4";

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {/* Compact Board Toolbar (Active Play Mode) */}
      {mode === "playing" && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#302442] bg-[#17102B] px-2.5 py-1.5 sm:px-3">
          <div className="flex items-center gap-2">
            {myCharacter && (
              <div className="flex items-center gap-1.5 rounded-lg border border-[#A855F7]/35 bg-[#110D20] px-2 py-1">
                {hideSecretCard ? (
                  <div className="flex h-6 w-6 items-center justify-center rounded bg-[#21183A] text-[#C4A7FF] text-[10px] font-bold">
                    ?
                  </div>
                ) : (
                  <div className="h-6 w-6 overflow-hidden rounded shrink-0">
                    <CharacterAvatar character={myCharacter} />
                  </div>
                )}
                <div className="leading-none">
                  <p className="text-[9px] uppercase tracking-wider text-[#A69BBE]">
                    Secret
                  </p>
                  <p className="text-[11px] font-bold text-[#F5F0FF]">
                    {hideSecretCard ? "Hidden" : myCharacter.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleHideSecret}
                  title={hideSecretCard ? "Show your card" : "Hide your card"}
                  className="rounded p-0.5 text-[#A69BBE] hover:bg-[#21183A] hover:text-[#F5F0FF] cursor-pointer"
                >
                  {hideSecretCard ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            )}

            <span className="rounded-lg border border-[#302442] bg-[#110D20] px-2 py-1 text-[11px] font-semibold text-[#F5F0FF]">
              <span className="text-[#35C98A] font-black">{activeCount}</span>/
              {characters.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {onShuffleBoard && (
              <button
                type="button"
                onClick={onShuffleBoard}
                title="Randomly shuffle cards"
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#302442] bg-[#110D20] px-2.5 text-[11px] font-semibold text-[#C4A7FF] hover:bg-[#21183A] hover:text-[#F5F0FF] cursor-pointer"
              >
                <Shuffle className="h-3 w-3" />
                <span>Shuffle</span>
              </button>
            )}

            {canEliminate && (
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndoElimination}
                className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#302442] bg-[#110D20] px-2.5 text-[11px] font-semibold text-[#F5F0FF] hover:bg-[#21183A] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Undo</span>
              </button>
            )}

            {canGuess && (
              <button
                type="button"
                onClick={onToggleGuessMode}
                className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  guessMode
                    ? "bg-rose-600 text-white shadow-md shadow-rose-500/25"
                    : "bg-gradient-to-r from-[#A855F7] to-[#8B5CF6] text-white hover:brightness-110"
                }`}
              >
                <Target className="h-3 w-3" />
                <span>{guessMode ? "Cancel Guess" : "Final Guess"}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "playing" && guessMode && (
        <div className="shrink-0 rounded-lg border border-rose-500/45 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200 flex items-center justify-between gap-2">
          <span>
            <strong>Final Guess Mode:</strong> Tap any active card below to guess!
          </span>
          <button
            type="button"
            onClick={onToggleGuessMode}
            className="text-rose-200 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Non-Scrollable Proportional 24-Character Grid */}
      <div className={`flex-1 min-h-0 grid gap-1.5 sm:gap-2 ${gridClass}`}>
        {characters.map((char) => {
          const isEliminated = eliminatedSet.has(char.id);
          const isSelectedSetup =
            mode === "selecting" && (pendingSelectId || myCharacterId) === char.id;

          return (
            <button
              key={char.id}
              type="button"
              disabled={
                mode === "selecting"
                  ? !onSelectForSetup
                  : guessMode
                    ? isEliminated || !canGuess
                    : !canEliminate
              }
              onClick={() => {
                if (mode === "selecting") {
                  onSelectForSetup?.(char.id);
                } else if (guessMode) {
                  if (!isEliminated && canGuess) onPickGuess(char);
                } else if (canEliminate) {
                  onToggleEliminate(char.id);
                }
              }}
              className={`group relative h-full min-h-0 flex flex-col overflow-hidden rounded-lg sm:rounded-xl border text-left transition-all duration-150 ${
                mode === "selecting"
                  ? isSelectedSetup
                    ? "border-[#35C98A] bg-[#21183A] ring-2 ring-[#35C98A]/60 shadow-md shadow-[#35C98A]/15"
                    : "border-[#302442] bg-[#17102B] hover:border-[#A855F7]"
                  : isEliminated
                    ? "border-[#302442]/45 bg-[#0F0A1D] opacity-35 grayscale"
                    : guessMode
                      ? "border-rose-400/75 bg-[#21183A] hover:ring-2 hover:ring-rose-500/70"
                      : "border-[#302442] bg-[#17102B] hover:border-[#A855F7]/70"
              } disabled:cursor-default cursor-pointer active:scale-[0.97]`}
            >
              {/* Status Badges */}
              {isSelectedSetup && (
                <span className="absolute right-1 top-1 z-10 inline-flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-[#35C98A] text-[#0B0718]">
                  <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                </span>
              )}

              {mode === "playing" && isEliminated && (
                <span className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B0718]/45">
                  <span className="rounded border border-[#F16B80]/50 bg-[#17102B]/90 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#F16B80]">
                    Out
                  </span>
                </span>
              )}

              {/* Portrait scales proportionally inside remaining card height */}
              <div className="flex-1 min-h-0 w-full flex items-center justify-center p-1">
                <CharacterAvatar
                  character={char}
                  className="h-full w-full max-h-full max-w-full"
                />
              </div>

              {/* Compact Character Name */}
              <div className="shrink-0 w-full px-1 py-0.5 sm:py-1 text-center border-t border-[#302442]/60 bg-[#110D20]/85">
                <p className="truncate text-[10px] sm:text-[11px] font-bold text-[#F5F0FF] leading-tight">
                  {char.name}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
