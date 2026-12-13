"use client";

import React, { useState } from "react";
import { Gamepad2, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useVisitor } from "@/components/providers/VisitorProvider";

export function WelcomeDialog() {
  const {
    isWelcomeOpen,
    previousSavedName,
    isReturningVisitor,
    hasSubmittedThisVisit,
    submitVisitorName,
    closeWelcomeDialog,
  } = useVisitor();

  const [nameInput, setNameInput] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError("Please enter a player name to continue.");
      return;
    }
    const ok = submitVisitorName(trimmed);
    if (!ok) {
      setError("Please enter a valid player name.");
      return;
    }
    setNameInput("");
    setError("");
  };

  return (
    <Dialog
      open={isWelcomeOpen}
      onOpenChange={(open) => {
        if (!open && hasSubmittedThisVisit) {
          closeWelcomeDialog();
        }
      }}
    >
      <DialogContent
        hideCloseButton={!hasSubmittedThisVisit}
        onInteractOutside={(e) => {
          if (!hasSubmittedThisVisit) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (!hasSubmittedThisVisit) e.preventDefault();
        }}
        className="max-w-md border-[#302442] bg-[#110D20] p-0 overflow-hidden"
      >
        <div className="relative p-7 sm:p-8 space-y-6">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-[#A855F7]/20 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#A855F7] to-[#8B5CF6] text-[#F5F0FF] shadow-lg shadow-[#A855F7]/25">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-black tracking-tight text-[#F5F0FF]">
                  GAMEHUB
                </p>
                <p className="text-[10px] font-bold tracking-[0.22em] text-[#C4A7FF]">
                  PLAY YOUR WAY.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="relative space-y-5">
            <DialogHeader className="space-y-1.5">
              <DialogTitle className="text-2xl font-bold text-[#F5F0FF]">
                {isReturningVisitor ? "Welcome back, player" : "Enter the arena"}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#A69BBE]">
                {isReturningVisitor
                  ? "Confirm your player name for this session or enter a new tag below."
                  : "Pick a display name to personalize your launcher. No account required."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <label
                htmlFor="visitor-name-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A69BBE]"
              >
                Player Name
              </label>
              <Input
                id="visitor-name-input"
                autoFocus
                maxLength={32}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (error) setError("");
                }}
                placeholder={previousSavedName || "Enter your player name"}
                className="h-11 bg-[#0B0718] border-[#302442] text-sm"
              />
              {error ? (
                <p className="text-xs font-medium text-[#F16B80]">{error}</p>
              ) : previousSavedName ? (
                <p className="text-xs text-[#716783]">
                  Last used name shown as placeholder. Type to continue.
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full gap-2">
              <span>Continue</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
