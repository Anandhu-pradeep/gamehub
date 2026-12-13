"use client";

import React from "react";
import { VisitorProvider } from "@/components/providers/VisitorProvider";
import { MultiplayerProvider } from "@/components/providers/MultiplayerProvider";
import { WelcomeDialog } from "@/components/welcome/WelcomeDialog";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <VisitorProvider>
      <MultiplayerProvider>
        {children}
        <WelcomeDialog />
      </MultiplayerProvider>
    </VisitorProvider>
  );
}
