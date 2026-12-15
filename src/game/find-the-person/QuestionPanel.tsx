"use client";

import React, { useState } from "react";
import { Check, HelpCircle, History, Lock, MessageSquare } from "lucide-react";
import {
  FIND_THE_PERSON_QUESTIONS,
  QUESTION_CATEGORIES,
  QuestionCategory,
} from "@/game/find-the-person/questions";
import { TurnLogEntry } from "@/game/find-the-person/engine";

interface QuestionPanelProps {
  isMyTurn: boolean;
  isSpectator?: boolean;
  askedQuestionIds: string[];
  history: TurnLogEntry[];
  submitting: boolean;
  onAskQuestion: (questionId: string) => void;
  defaultTab?: "questions" | "history";
}

export function QuestionPanel({
  isMyTurn,
  isSpectator = false,
  askedQuestionIds,
  history,
  submitting,
  onAskQuestion,
  defaultTab = "questions",
}: QuestionPanelProps) {
  const [activeTab, setActiveTab] = useState<"questions" | "history">(defaultTab);
  const [selectedCategory, setSelectedCategory] = useState<
    "All" | QuestionCategory
  >("All");

  const askedSet = new Set(askedQuestionIds);
  const visibleQuestions = FIND_THE_PERSON_QUESTIONS.filter(
    (q) => selectedCategory === "All" || q.category === selectedCategory
  );

  const latestAnswer =
    history.length > 0 ? history[history.length - 1] : null;

  return (
    <div className="h-full min-h-0 flex flex-col rounded-2xl border border-[#1E334D] bg-[#101B2B] p-3.5 sm:p-4 gap-3">
      {/* Top Tabs + Turn Status */}
      <div className="shrink-0 flex items-center justify-between gap-2 pr-7 lg:pr-0">
        <div className="flex items-center gap-1 rounded-xl border border-[#1E334D] bg-[#0D1523] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("questions")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "questions"
                ? "bg-[#00D6A0] text-[#080D16]"
                : "text-[#A6B3C5] hover:text-white"
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Questions</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
              activeTab === "history"
                ? "bg-[#00D6A0] text-[#080D16]"
                : "text-[#A6B3C5] hover:text-white"
            }`}
          >
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>History ({history.length})</span>
          </button>
        </div>

        <span
          className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
            isSpectator
              ? "border border-[#1E334D] bg-[#0D1523] text-[#A6B3C5]"
              : isMyTurn
                ? "border border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#00D6A0]"
                : "border border-[#1E334D] bg-[#0D1523] text-[#A6B3C5]"
          }`}
        >
          {isSpectator ? (
            <>
              <Lock className="h-3 w-3" />
              <span>Spectator</span>
            </>
          ) : isMyTurn ? (
            "Your Turn"
          ) : (
            "Wait Turn"
          )}
        </span>
      </div>

      {/* Compact Latest Move Banner */}
      {latestAnswer && (
        <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#0D1523] px-3 py-2 text-[11px] flex items-center justify-between gap-2">
          <span className="truncate text-[#A6B3C5]">
            <strong className="text-[#70F0C4]">{latestAnswer.actorName}:</strong>{" "}
            {latestAnswer.type === "question"
              ? latestAnswer.questionText
              : `Guessed ${latestAnswer.targetCharacterName}`}
          </span>
          {latestAnswer.type === "question" && (
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                latestAnswer.answer
                  ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                  : "bg-rose-500/20 text-rose-300"
              }`}
            >
              {latestAnswer.answer ? "Yes" : "No"}
            </span>
          )}
        </div>
      )}

      {activeTab === "questions" ? (
        <div className="flex-1 min-h-0 flex flex-col gap-2.5">
          {/* Category Pills */}
          <div className="shrink-0 flex flex-wrap gap-1">
            {(["All", ...QUESTION_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md px-2 py-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#00D6A0] text-[#080D16]"
                    : "border border-[#1E334D] bg-[#0D1523] text-[#A6B3C5] hover:text-[#F4F7FA]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Predefined Question List (scrollable inside panel only) */}
          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
            {visibleQuestions.map((q) => {
              const alreadyAsked = askedSet.has(q.id);
              const disabled =
                !isMyTurn || isSpectator || alreadyAsked || submitting;
              return (
                <button
                  key={q.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onAskQuestion(q.id)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-all ${
                    alreadyAsked
                      ? "border-[#1E334D]/60 bg-[#0D1523]/60 text-[#718096] line-through"
                      : isMyTurn && !isSpectator
                        ? "border-[#1E334D] bg-[#0D1523] text-[#F4F7FA] hover:border-[#00D6A0] hover:bg-[#121E2E] cursor-pointer"
                        : "border-[#1E334D]/70 bg-[#0D1523]/70 text-[#A6B3C5]/70"
                  } disabled:cursor-not-allowed`}
                >
                  <span>{q.text}</span>
                  {alreadyAsked && (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#00D6A0]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1E334D] bg-[#0D1523]/60 py-10 px-4 text-center space-y-2">
              <MessageSquare className="h-5 w-5 text-[#718096]" />
              <p className="text-xs text-[#A6B3C5]">
                No questions asked yet. Pick a Yes/No question to start narrowing down!
              </p>
            </div>
          ) : (
            [...history].reverse().map((entry) => (
              <div
                key={entry.seq}
                className="rounded-xl border border-[#1E334D] bg-[#0D1523] px-3 py-2 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#70F0C4] truncate">
                    {entry.actorName}
                  </span>
                  {entry.type === "question" ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        entry.answer
                          ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {entry.answer ? "Yes" : "No"}
                    </span>
                  ) : (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        entry.correct
                          ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                          : "bg-rose-500/20 text-rose-300"
                      }`}
                    >
                      {entry.correct ? "Correct Guess" : "Wrong Guess"}
                    </span>
                  )}
                </div>
                <p className="text-[#F4F7FA]/90">
                  {entry.type === "question"
                    ? entry.questionText
                    : `Guessed ${entry.targetCharacterName}`}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
