"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Game } from "@/data/games";
import {
  clearRecentlyPlayed,
  getRecentlyPlayed,
  getSavedVisitorName,
  RecentlyPlayedEntry,
  recordRecentlyPlayed,
  saveVisitorName,
} from "@/lib/storage";

interface VisitorContextValue {
  visitorName: string;
  previousSavedName: string;
  isReturningVisitor: boolean;
  isWelcomeOpen: boolean;
  hasSubmittedThisVisit: boolean;
  recentlyPlayed: RecentlyPlayedEntry[];
  submitVisitorName: (name: string) => boolean;
  openWelcomeDialog: () => void;
  closeWelcomeDialog: () => void;
  trackGameLaunch: (game: Pick<Game, "id" | "slug">) => void;
  clearHistory: () => void;
}

const VisitorContext = createContext<VisitorContextValue | null>(null);

export function VisitorProvider({ children }: { children: React.ReactNode }) {
  const [visitorName, setVisitorName] = useState("");
  const [previousSavedName, setPreviousSavedName] = useState("");
  const [isReturningVisitor, setIsReturningVisitor] = useState(false);
  const [isWelcomeOpen, setIsWelcomeOpen] = useState(false);
  const [hasSubmittedThisVisit, setHasSubmittedThisVisit] = useState(false);
  const [recentlyPlayed, setRecentlyPlayed] = useState<RecentlyPlayedEntry[]>([]);

  useEffect(() => {
    const frameId = requestAnimationFrame(() => {
      const saved = getSavedVisitorName();
      setPreviousSavedName(saved);
      setIsReturningVisitor(Boolean(saved));
      setRecentlyPlayed(getRecentlyPlayed());
      if (saved) {
        setVisitorName(saved);
        setHasSubmittedThisVisit(true);
        setIsWelcomeOpen(false);
      } else {
        setIsWelcomeOpen(true);
      }
    });
    return () => cancelAnimationFrame(frameId);
  }, []);

  const submitVisitorName = useCallback((rawName: string): boolean => {
    const trimmed = rawName.trim();
    if (!trimmed) return false;
    const saved = saveVisitorName(trimmed);
    setVisitorName(saved);
    setPreviousSavedName(saved);
    setHasSubmittedThisVisit(true);
    setIsWelcomeOpen(false);
    return true;
  }, []);

  const openWelcomeDialog = useCallback(() => {
    setPreviousSavedName(getSavedVisitorName() || visitorName);
    setIsWelcomeOpen(true);
  }, [visitorName]);

  const closeWelcomeDialog = useCallback(() => {
    if (hasSubmittedThisVisit) {
      setIsWelcomeOpen(false);
    }
  }, [hasSubmittedThisVisit]);

  const trackGameLaunch = useCallback((game: Pick<Game, "id" | "slug">) => {
    const updated = recordRecentlyPlayed(game.id, game.slug);
    setRecentlyPlayed(updated);
  }, []);

  const clearHistory = useCallback(() => {
    setRecentlyPlayed(clearRecentlyPlayed());
  }, []);

  return (
    <VisitorContext.Provider
      value={{
        visitorName,
        previousSavedName,
        isReturningVisitor,
        isWelcomeOpen,
        hasSubmittedThisVisit,
        recentlyPlayed,
        submitVisitorName,
        openWelcomeDialog,
        closeWelcomeDialog,
        trackGameLaunch,
        clearHistory,
      }}
    >
      {children}
    </VisitorContext.Provider>
  );
}

export function useVisitor() {
  const ctx = useContext(VisitorContext);
  if (!ctx) {
    throw new Error("useVisitor must be used inside VisitorProvider");
  }
  return ctx;
}
