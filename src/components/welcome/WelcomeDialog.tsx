"use client";

import React, { useState } from "react";
import { ArrowRight } from "lucide-react";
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
import { GameHubLogo } from "@/components/layout/GameHubLogo";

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
        className="max-w-md border-white/12 bg-[#0D1523]/95 p-0 overflow-hidden"
      >
        <div className="relative p-7 sm:p-8 space-y-6">
          <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-72 rounded-full bg-gradient-to-r from-[#00D6A0]/20 to-[#246BFD]/20 blur-3xl" />

          <div className="relative">
            <GameHubLogo showTagline size="lg" />
          </div>

          <form onSubmit={handleSubmit} className="relative space-y-5">
            <DialogHeader className="space-y-1.5">
              <DialogTitle className="font-heading text-2xl font-bold text-[#F4F7FA]">
                {isReturningVisitor ? "Welcome back, player" : "Ready to play?"}
              </DialogTitle>
              <DialogDescription className="text-sm text-[#A6B3C5]">
                {isReturningVisitor
                  ? "Confirm your player name for this session or enter a new tag below."
                  : "Pick a display name to personalize GameHub. No account required."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2">
              <label
                htmlFor="visitor-name-input"
                className="block text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]"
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
                className="h-11"
              />
              {error ? (
                <p className="text-xs font-medium text-[#FB7185]">{error}</p>
              ) : previousSavedName ? (
                <p className="text-xs text-[#718096]">
                  Last used name shown as placeholder. Type to continue.
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" className="w-full gap-2">
              <span>Let&apos;s Play</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
