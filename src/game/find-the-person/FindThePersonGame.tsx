"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bot,
  CheckCircle2,
  Crown,
  HelpCircle,
  History,
  Loader2,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Target,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  FIND_THE_PERSON_CHARACTERS,
  PersonCharacter,
  getCharacterById,
} from "@/game/find-the-person/characters";
import {
  getIncompatibleCharacterIds,
  getQuestionById,
} from "@/game/find-the-person/questions";
import {
  AiDifficulty,
  TurnLogEntry,
  computeQuestionAnswer,
  cryptoRandomIndex,
  decideAiTurn,
  pickRandomCharacter,
} from "@/game/find-the-person/engine";
import { CharacterAvatar } from "@/game/find-the-person/CharacterAvatar";
import { FindPersonBoard } from "@/game/find-the-person/FindPersonBoard";
import { QuestionPanel } from "@/game/find-the-person/QuestionPanel";
import { useMultiplayer } from "@/components/providers/MultiplayerProvider";
import { useVisitor } from "@/components/providers/VisitorProvider";
import type { FtpActionPayload, FtpClientView } from "@/server/find-the-person-engine";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FindThePersonGameProps {
  mode?: "local" | "multiplayer";
  onExitGame: () => void;
}

function shuffleCharacters(source: readonly PersonCharacter[]): PersonCharacter[] {
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = cryptoRandomIndex(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function FindThePersonGame({
  mode = "local",
  onExitGame,
}: FindThePersonGameProps) {
  const { visitorName, previousSavedName } = useVisitor();
  const {
    room,
    playerId,
    sendServerAction,
    subscribeServerChannel,
  } = useMultiplayer();

  const isMp = mode === "multiplayer" && Boolean(room);
  const localPlayerName =
    visitorName || previousSavedName || "You";

  // ---------------- COMMON UI STATE ----------------
  const [boardCharacters, setBoardCharacters] = useState<PersonCharacter[]>(() => [
    ...FIND_THE_PERSON_CHARACTERS,
  ]);
  const [pendingSelectId, setPendingSelectId] = useState<string | null>(null);
  const [hideSecretCard, setHideSecretCard] = useState(false);
  const [guessMode, setGuessMode] = useState(false);
  const [guessCandidate, setGuessCandidate] = useState<PersonCharacter | null>(null);
  const [mobilePanelTab, setMobilePanelTab] = useState<"questions" | "history" | null>(null);
  const [qaPopup, setQaPopup] = useState<{
    questionText: string;
    answer: boolean;
  } | null>(null);
  const pendingMpQaPopupRef = useRef(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // ---------------- SINGLE-PLAYER (VS AI BOT) STATE ----------------
  const [difficulty, setDifficulty] = useState<AiDifficulty>("medium");
  const [aiPhase, setAiPhase] = useState<"selecting" | "playing" | "finished">(
    "selecting"
  );
  const [myLocalCharId, setMyLocalCharId] = useState<string | null>(null);
  const aiSecretIdRef = useRef<string | null>(null);
  const [revealedAiCharId, setRevealedAiCharId] = useState<string | null>(null);
  const [aiTurnOwner, setAiTurnOwner] = useState<"human" | "ai">("human");
  const [aiWinner, setAiWinner] = useState<"human" | "ai" | null>(null);
  const [aiWinReason, setAiWinReason] = useState<string>("");
  const [localEliminatedIds, setLocalEliminatedIds] = useState<string[]>([]);
  const [localUndoStack, setLocalUndoStack] = useState<string[][]>([]);
  const [localAskedIds, setLocalAskedIds] = useState<string[]>([]);
  const [aiCandidateIds, setAiCandidateIds] = useState<string[]>(() =>
    FIND_THE_PERSON_CHARACTERS.map((c) => c.id)
  );
  const [aiAskedIds, setAiAskedIds] = useState<string[]>([]);
  const [localHistory, setLocalHistory] = useState<TurnLogEntry[]>([]);
  const localSeqRef = useRef(0);

  // Shuffle board order on client mount without causing SSR hydration mismatch
  useEffect(() => {
    queueMicrotask(() => {
      setBoardCharacters(shuffleCharacters(FIND_THE_PERSON_CHARACTERS));
    });
  }, []);

  const handleShuffleBoard = () => {
    setBoardCharacters((prev) => shuffleCharacters(prev));
  };

  // ---------------- MULTIPLAYER SERVER-AUTHORITATIVE VIEW ----------------
  const [mpView, setMpView] = useState<FtpClientView | null>(null);

  useEffect(() => {
    if (!isMp) return;
    return subscribeServerChannel<FtpClientView>(
      "ftp:state",
      (view) => {
        setMpView(view);
        setActionError(null);
        if (view.phase !== "playing") {
          pendingMpQaPopupRef.current = false;
          setQaPopup(null);
        } else if (pendingMpQaPopupRef.current) {
          const latestMine = [...view.history]
            .reverse()
            .find((h) => h.type === "question" && h.actorId === playerId);
          if (
            latestMine &&
            latestMine.type === "question" &&
            typeof latestMine.questionText === "string" &&
            typeof latestMine.answer === "boolean"
          ) {
            pendingMpQaPopupRef.current = false;
            setQaPopup({
              questionText: latestMine.questionText,
              answer: latestMine.answer,
            });
          }
        }
      },
      "ftp:request_state"
    );
  }, [isMp, playerId, subscribeServerChannel]);

  // AI Turn Execution Effect (Single-Player Mode)
  useEffect(() => {
    if (isMp || aiPhase !== "playing" || aiTurnOwner !== "ai") return;

    const timer = setTimeout(() => {
      const decision = decideAiTurn(difficulty, aiCandidateIds, aiAskedIds);

      if (decision.type === "guess") {
        const guessedChar = getCharacterById(decision.characterId);
        const correct = decision.characterId === myLocalCharId;
        localSeqRef.current += 1;
        setLocalHistory((prev) => [
          ...prev,
          {
            seq: localSeqRef.current,
            actorId: "ai-bot",
            actorName: `AI Bot (${difficulty.toUpperCase()})`,
            type: "guess",
            targetCharacterId: decision.characterId,
            targetCharacterName: guessedChar?.name || "Unknown",
            correct,
            timestamp: Date.now(),
          },
        ]);
        setRevealedAiCharId(aiSecretIdRef.current);
        setAiPhase("finished");
        setGuessMode(false);
        setGuessCandidate(null);
        if (correct) {
          setAiWinner("ai");
          setAiWinReason(`AI Bot deduced your secret character (${guessedChar?.name})!`);
        } else {
          setAiWinner("human");
          setAiWinReason(`AI Bot guessed ${guessedChar?.name} incorrectly — you win!`);
        }
        return;
      }

      const q = getQuestionById(decision.questionId);
      if (!q || !myLocalCharId) return;
      const answer = computeQuestionAnswer(myLocalCharId, q.id);
      if (answer === null) return;

      const incompatible = new Set(
        getIncompatibleCharacterIds(FIND_THE_PERSON_CHARACTERS, q.id, answer)
      );

      setAiAskedIds((prev) => [...prev, q.id]);
      setAiCandidateIds((prev) => prev.filter((id) => !incompatible.has(id)));
      localSeqRef.current += 1;
      setLocalHistory((prev) => [
        ...prev,
        {
          seq: localSeqRef.current,
          actorId: "ai-bot",
          actorName: `AI Bot (${difficulty.toUpperCase()})`,
          type: "question",
          questionId: q.id,
          questionText: q.text,
          answer,
          timestamp: Date.now(),
        },
      ]);
      setAiTurnOwner("human");
    }, 850);

    return () => clearTimeout(timer);
  }, [isMp, aiPhase, aiTurnOwner, difficulty, aiCandidateIds, aiAskedIds, myLocalCharId]);

  // ---------------- LOCAL MODE HANDLERS ----------------
  const handleStartAiMatch = () => {
    if (!pendingSelectId) return;
    const aiPick = pickRandomCharacter();
    aiSecretIdRef.current = aiPick.id;
    setRevealedAiCharId(null);
    setMyLocalCharId(pendingSelectId);
    setLocalEliminatedIds([]);
    setLocalUndoStack([]);
    setLocalAskedIds([]);
    setAiCandidateIds(FIND_THE_PERSON_CHARACTERS.map((c) => c.id));
    setAiAskedIds([]);
    setLocalHistory([]);
    localSeqRef.current = 0;
    setAiWinner(null);
    setAiWinReason("");
    setGuessMode(false);
    setGuessCandidate(null);
    setQaPopup(null);
    setBoardCharacters(shuffleCharacters(FIND_THE_PERSON_CHARACTERS));
    setAiTurnOwner(cryptoRandomIndex(2) === 0 ? "human" : "ai");
    setAiPhase("playing");
  };

  const handleResetLocalMatch = () => {
    aiSecretIdRef.current = null;
    setRevealedAiCharId(null);
    setMyLocalCharId(null);
    setPendingSelectId(null);
    setLocalEliminatedIds([]);
    setLocalUndoStack([]);
    setLocalAskedIds([]);
    setAiCandidateIds(FIND_THE_PERSON_CHARACTERS.map((c) => c.id));
    setAiAskedIds([]);
    setLocalHistory([]);
    setAiWinner(null);
    setAiWinReason("");
    setGuessMode(false);
    setGuessCandidate(null);
    setQaPopup(null);
    setBoardCharacters(shuffleCharacters(FIND_THE_PERSON_CHARACTERS));
    setAiPhase("selecting");
  };

  const handleLocalAskQuestion = (questionId: string) => {
    if (aiPhase !== "playing" || aiTurnOwner !== "human") return;
    if (localAskedIds.includes(questionId)) return;
    const q = getQuestionById(questionId);
    if (!q || !aiSecretIdRef.current) return;

    const answer = computeQuestionAnswer(aiSecretIdRef.current, questionId);
    if (answer === null) return;

    localSeqRef.current += 1;
    setLocalAskedIds((prev) => [...prev, questionId]);
    setLocalHistory((prev) => [
      ...prev,
      {
        seq: localSeqRef.current,
        actorId: "human",
        actorName: localPlayerName,
        type: "question",
        questionId: q.id,
        questionText: q.text,
        answer,
        timestamp: Date.now(),
      },
    ]);
    setGuessMode(false);
    setQaPopup({ questionText: q.text, answer });
    setAiTurnOwner("ai");
  };

  const handleLocalToggleEliminate = (charId: string) => {
    if (aiPhase !== "playing") return;
    setLocalUndoStack((prev) => [...prev.slice(-39), localEliminatedIds]);
    setLocalEliminatedIds((prev) =>
      prev.includes(charId)
        ? prev.filter((id) => id !== charId)
        : [...prev, charId]
    );
  };

  const handleLocalUndo = () => {
    if (localUndoStack.length === 0) return;
    const previous = localUndoStack[localUndoStack.length - 1];
    setLocalUndoStack((prev) => prev.slice(0, -1));
    setLocalEliminatedIds(previous);
  };

  const handleLocalConfirmGuess = () => {
    if (!guessCandidate || aiPhase !== "playing" || aiTurnOwner !== "human") {
      return;
    }
    const correct = guessCandidate.id === aiSecretIdRef.current;
    localSeqRef.current += 1;
    setLocalHistory((prev) => [
      ...prev,
      {
        seq: localSeqRef.current,
        actorId: "human",
        actorName: localPlayerName,
        type: "guess",
        targetCharacterId: guessCandidate.id,
        targetCharacterName: guessCandidate.name,
        correct,
        timestamp: Date.now(),
      },
    ]);
    setRevealedAiCharId(aiSecretIdRef.current);
    setAiPhase("finished");
    setGuessMode(false);
    setGuessCandidate(null);
    setQaPopup(null);
    if (correct) {
      setAiWinner("human");
      setAiWinReason(
        `${localPlayerName} guessed the correct person (${guessCandidate.name})!`
      );
    } else {
      const actual = aiSecretIdRef.current
        ? getCharacterById(aiSecretIdRef.current)
        : null;
      setAiWinner("ai");
      setAiWinReason(
        `${localPlayerName} guessed the wrong person (${guessCandidate.name}). AI Bot's secret person was ${actual?.name || "someone else"}!`
      );
    }
  };

  // ---------------- MULTIPLAYER ACTION HELPER ----------------
  const dispatchMpAction = async (action: FtpActionPayload) => {
    setActionError(null);
    setSubmitting(true);
    const res = await sendServerAction("ftp:action", action);
    setSubmitting(false);
    if (!res?.ok) {
      pendingMpQaPopupRef.current = false;
      if (res?.error) {
        setActionError(res.error);
      }
    }
    return res;
  };

  const mobileQaPopup = qaPopup ? (
    <div className="lg:hidden fixed top-3 inset-x-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
      <div
        className={`mx-auto max-w-md rounded-2xl border p-3.5 shadow-2xl backdrop-blur-xl ${
          qaPopup.answer
            ? "border-[#00D6A0]/60 bg-[#0D1523]/95 shadow-[#00D6A0]/15"
            : "border-[#FB7185]/60 bg-[#0D1523]/95 shadow-[#FB7185]/15"
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#A6B3C5]">
              Answer Received
            </p>
            <p className="text-sm font-semibold text-[#F4F7FA] leading-snug">
              {qaPopup.questionText}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-wide ${
                qaPopup.answer
                  ? "bg-[#00D6A0] text-[#080D16]"
                  : "bg-[#FB7185] text-[#080D16]"
              }`}
            >
              {qaPopup.answer ? "YES" : "NO"}
            </span>
            <button
              type="button"
              aria-label="Close answer popup"
              onClick={() => setQaPopup(null)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/15 bg-[#121E2E] text-[#A6B3C5] hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  // Never fall back to Single Player when launched in multiplayer mode
  if (mode === "multiplayer" && !room) {
    return null;
  }

  // ==================== RENDER MULTIPLAYER ====================
  if (isMp && room) {
    if (!mpView) {
      return (
        <div className="mx-auto w-full max-w-md rounded-2xl border border-[#1E334D] bg-[#101B2B] p-8 text-center space-y-3 shadow-2xl">
          <Loader2 className="h-7 w-7 animate-spin text-[#00D6A0] mx-auto" />
          <p className="text-sm font-semibold text-[#F4F7FA]">
            Syncing Find the Person match state...
          </p>
        </div>
      );
    }

    if (mpView.phase === "waiting_players") {
      return (
        <div className="mx-auto w-full max-w-lg rounded-2xl border border-[#1E334D] bg-[#101B2B] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <Badge variant="green">
            Room {room.roomCode} · {room.players.length} / 2 Players
          </Badge>
          <div className="space-y-1.5">
            <h2 className="text-xl font-black text-[#F4F7FA]">
              Waiting for Opponent
            </h2>
            <p className="text-xs sm:text-sm text-[#A6B3C5]">
              Find the Person is a 2-player head-to-head match. Share code{" "}
              <span className="font-mono font-bold text-[#F4F7FA]">
                {room.roomCode}
              </span>{" "}
              with your friend to begin!
            </p>
          </div>
          <div className="flex justify-center gap-2">
            {room.players.map((p) => (
              <span
                key={p.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E334D] bg-[#0D1523] px-3 py-1.5 text-xs font-semibold text-[#F4F7FA]"
              >
                <span className="h-2 w-2 rounded-full bg-[#00D6A0]" />
                {p.name}
              </span>
            ))}
          </div>
        </div>
      );
    }

    const opponentSummary = mpView.players.find((p) => p.id !== playerId);
    const isMyTurn =
      mpView.phase === "playing" &&
      mpView.isParticipant &&
      mpView.currentTurnPlayerId === playerId;
    const currentTurnName =
      mpView.players.find((p) => p.id === mpView.currentTurnPlayerId)?.name ||
      "Player";

    if (mpView.phase === "selecting") {
      const iAlreadySelected = Boolean(mpView.myCharacterId);
      const selectedPreview = pendingSelectId
        ? getCharacterById(pendingSelectId)
        : null;

      return (
        <div className="flex-1 min-h-0 flex flex-col gap-2">
          {/* Compact Selection Header */}
          <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <Badge variant="violet">Room {room.roomCode}</Badge>
              <h2 className="text-sm sm:text-base font-black text-[#F4F7FA] truncate">
                {mpView.isSpectator
                  ? "Players picking secret characters..."
                  : iAlreadySelected
                    ? `Locked! Waiting for ${opponentSummary?.name || "opponent"}...`
                    : selectedPreview
                      ? `Selected: ${selectedPreview.name}`
                      : "Pick Your Secret Character"}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="hidden sm:flex items-center gap-1.5">
                {mpView.players.map((p) => (
                  <span
                    key={p.id}
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                      p.selected
                        ? "border-[#00D6A0]/50 bg-[#00D6A0]/15 text-[#00D6A0]"
                        : "border-[#1E334D] bg-[#0D1523] text-[#A6B3C5]"
                    }`}
                  >
                    {p.selected ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                    <span>{p.name}</span>
                  </span>
                ))}
              </div>

              {mpView.isParticipant && !iAlreadySelected && (
                <button
                  type="button"
                  disabled={!pendingSelectId || submitting}
                  onClick={() => {
                    if (!pendingSelectId) return;
                    dispatchMpAction({
                      type: "select_character",
                      characterId: pendingSelectId,
                    });
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3.5 text-xs font-bold text-[#080D16] disabled:opacity-40 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Lock Secret</span>
                </button>
              )}
            </div>
          </div>

          {actionError && (
            <div className="shrink-0 rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-1.5 text-xs text-[#FB7185]">
              {actionError}
            </div>
          )}

          <FindPersonBoard
            mode="selecting"
            characters={boardCharacters}
            myCharacterId={mpView.myCharacterId}
            pendingSelectId={pendingSelectId}
            eliminatedIds={[]}
            canEliminate={false}
            canGuess={false}
            guessMode={false}
            canUndo={false}
            hideSecretCard={false}
            onToggleHideSecret={() => {}}
            onSelectForSetup={
              mpView.isParticipant && !iAlreadySelected
                ? (id) => setPendingSelectId(id)
                : undefined
            }
            onToggleEliminate={() => {}}
            onUndoElimination={() => {}}
            onToggleGuessMode={() => {}}
            onPickGuess={() => {}}
          />
        </div>
      );
    }

    // Playing OR Finished Multiplayer Screen
    const p1 = mpView.players[0];
    const p2 = mpView.players[1];
    const p1Char =
      mpView.revealedCharacters && p1
        ? getCharacterById(mpView.revealedCharacters[p1.id])
        : null;
    const p2Char =
      mpView.revealedCharacters && p2
        ? getCharacterById(mpView.revealedCharacters[p2.id])
        : null;
    const winnerName =
      mpView.players.find((p) => p.id === mpView.winnerId)?.name || "Winner";
    const finalGuessEntry = [...mpView.history]
      .reverse()
      .find((h) => h.type === "guess");

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2">
        {mpView.phase === "playing" ? mobileQaPopup : null}
        {/* Compact Match Top Status Bar */}
        <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-1.5 sm:px-4 sm:py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="violet">Room {room.roomCode}</Badge>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                mpView.phase === "finished"
                  ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                  : isMyTurn
                    ? "bg-[#00D6A0]/20 text-[#00D6A0] ring-1 ring-[#00D6A0]/40"
                    : "bg-[#0D1523] text-[#70F0C4] border border-[#1E334D]"
              }`}
            >
              {mpView.phase === "finished"
                ? `${winnerName} Won!`
                : isMyTurn
                  ? "Your Turn to Ask or Guess"
                  : `${currentTurnName}'s Turn`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {mpView.players.map((p) => (
              <div
                key={p.id}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 ${
                  mpView.currentTurnPlayerId === p.id &&
                  mpView.phase === "playing"
                    ? "border-[#00D6A0] bg-[#121E2E]"
                    : "border-[#1E334D] bg-[#0D1523]"
                }`}
              >
                <Users className="h-3 w-3 text-[#70F0C4]" />
                <span className="font-bold text-[#F4F7FA]">
                  {p.name}
                  {p.id === playerId ? " (You)" : ""}
                </span>
                <span className="text-[#A6B3C5]">· {p.remainingCount}</span>
              </div>
            ))}
          </div>
        </div>

        {actionError && (
          <div className="shrink-0 rounded-lg border border-[#FB7185]/40 bg-[#FB7185]/10 px-3 py-1.5 text-xs text-[#FB7185]">
            {actionError}
          </div>
        )}

        {/* Non-Scrollable Board + Side Question Panel */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-8 min-h-0 flex flex-col">
            <FindPersonBoard
              mode="playing"
              characters={boardCharacters}
              myCharacterId={mpView.myCharacterId}
              eliminatedIds={mpView.myEliminatedIds}
              canEliminate={mpView.phase === "playing" && mpView.isParticipant}
              canGuess={isMyTurn}
              guessMode={guessMode}
              canUndo={mpView.canUndoElimination}
              hideSecretCard={hideSecretCard}
              onToggleHideSecret={() => setHideSecretCard((v) => !v)}
              onToggleEliminate={(charId) => {
                dispatchMpAction({ type: "toggle_eliminate", characterId: charId });
              }}
              onShuffleBoard={handleShuffleBoard}
              onUndoElimination={() => {
                dispatchMpAction({ type: "undo_eliminate" });
              }}
              onToggleGuessMode={() => setGuessMode((v) => !v)}
              onPickGuess={(char) => setGuessCandidate(char)}
            />
          </div>

          <div className="hidden lg:flex lg:col-span-4 min-h-0 flex-col">
            <QuestionPanel
              isMyTurn={isMyTurn}
              isSpectator={mpView.isSpectator}
              askedQuestionIds={mpView.myAskedQuestionIds}
              history={mpView.history}
              submitting={submitting}
              onAskQuestion={(qId) => {
                setGuessMode(false);
                dispatchMpAction({ type: "ask_question", questionId: qId });
              }}
            />
          </div>
        </div>

        {/* Mobile Bottom Bar for Questions & History */}
        <div className="lg:hidden shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobilePanelTab("questions")}
            className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3 text-xs font-bold text-[#080D16] cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>{isMyTurn ? "Ask Question" : "View Questions"}</span>
          </button>
          <button
            type="button"
            onClick={() => setMobilePanelTab("history")}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3.5 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
          >
            <History className="h-3.5 w-3.5" />
            <span>History ({mpView.history.length})</span>
          </button>
        </div>

        <Dialog
          open={mobilePanelTab !== null}
          onOpenChange={(open) => {
            if (!open) setMobilePanelTab(null);
          }}
        >
          <DialogContent className="max-w-md border-[#1E334D] bg-[#0D1523] p-3 h-[75vh] flex flex-col">
            <DialogHeader className="sr-only">
              <DialogTitle>Questions and History</DialogTitle>
              <DialogDescription>Ask predefined questions or view history</DialogDescription>
            </DialogHeader>
            <div className="flex-1 min-h-0">
              <QuestionPanel
                key={mobilePanelTab || "mp-panel"}
                defaultTab={mobilePanelTab || "questions"}
                isMyTurn={isMyTurn}
                isSpectator={mpView.isSpectator}
                askedQuestionIds={mpView.myAskedQuestionIds}
                history={mpView.history}
                submitting={submitting}
                onAskQuestion={(qId) => {
                  pendingMpQaPopupRef.current = true;
                  setGuessMode(false);
                  setMobilePanelTab(null);
                  dispatchMpAction({ type: "ask_question", questionId: qId });
                }}
              />
            </div>
          </DialogContent>
        </Dialog>

        {/* Multiplayer Guess Confirmation Dialog */}
        <Dialog
          open={Boolean(guessCandidate)}
          onOpenChange={(open) => {
            if (!open) setGuessCandidate(null);
          }}
        >
          <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-4">
            <DialogHeader className="space-y-1.5 text-center sm:text-center">
              <DialogTitle className="text-xl font-black text-center">
                Confirm Final Guess
              </DialogTitle>
              <DialogDescription className="text-xs text-center text-[#A6B3C5]">
                If you guess right, you win immediately. If wrong, {opponentSummary?.name || "your opponent"} wins!
              </DialogDescription>
            </DialogHeader>

            {guessCandidate && (
              <div className="mx-auto w-32 overflow-hidden rounded-xl border border-[#00D6A0]/60 bg-[#0D1523]">
                <div className="aspect-square p-2">
                  <CharacterAvatar character={guessCandidate} />
                </div>
                <div className="border-t border-[#1E334D] py-1.5 text-sm font-bold">
                  {guessCandidate.name}
                </div>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setGuessCandidate(null)}
                className="flex-1 h-10 rounded-lg border border-[#1E334D] bg-[#0D1523] text-xs font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!guessCandidate || submitting}
                onClick={async () => {
                  if (!guessCandidate) return;
                  const targetId = guessCandidate.id;
                  setGuessCandidate(null);
                  setGuessMode(false);
                  await dispatchMpAction({
                    type: "make_guess",
                    characterId: targetId,
                  });
                }}
                className="flex-1 h-10 rounded-lg bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                Confirm Final Guess
              </button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Multiplayer Win/Loss Screen */}
        <Dialog open={mpView.phase === "finished"}>
          <DialogContent className="max-w-md border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
                mpView.winnerId === playerId
                  ? "border-[#00D6A0]/50 bg-[#00D6A0]/15 text-[#00D6A0]"
                  : "border-[#00D6A0]/40 bg-[#00D6A0]/15 text-[#70F0C4]"
              }`}
            >
              {mpView.winnerId === playerId ? (
                <Trophy className="h-7 w-7" />
              ) : (
                <Crown className="h-7 w-7" />
              )}
            </div>

            <DialogHeader className="space-y-1.5 text-center sm:text-center">
              <DialogTitle className="text-2xl font-black text-center">
                {mpView.isSpectator
                  ? `${winnerName} Won the Match!`
                  : mpView.winnerId === playerId
                    ? "Victory! You Found the Person"
                    : `${winnerName} Won This Round`}
              </DialogTitle>
              <DialogDescription className="text-xs text-center text-[#A6B3C5]">
                {mpView.winReason === "correct_guess" && finalGuessEntry
                  ? `${finalGuessEntry.actorName} guessed the correct person${
                      finalGuessEntry.targetCharacterName
                        ? ` (${finalGuessEntry.targetCharacterName})`
                        : ""
                    }!`
                  : mpView.winReason === "wrong_guess" && finalGuessEntry
                    ? `${finalGuessEntry.actorName} guessed the wrong person${
                        finalGuessEntry.targetCharacterName
                          ? ` (${finalGuessEntry.targetCharacterName})`
                          : ""
                      } — ${winnerName} wins!`
                    : mpView.winReason === "correct_guess"
                      ? "Correct character identification."
                      : mpView.winReason === "wrong_guess"
                        ? "A final guess missed — match awarded to opponent."
                        : "Opponent left the match."}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-3">
              {[
                { player: p1, char: p1Char },
                { player: p2, char: p2Char },
              ].map(({ player, char }, i) => (
                <div
                  key={player?.id || i}
                  className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-3 space-y-2"
                >
                  <p className="truncate text-[11px] font-semibold text-[#A6B3C5]">
                    {player?.name}
                    {player?.id === playerId ? " (You)" : ""}
                  </p>
                  {char ? (
                    <>
                      <div className="mx-auto h-20 w-20">
                        <CharacterAvatar character={char} />
                      </div>
                      <p className="text-sm font-black text-[#F4F7FA]">
                        {char.name}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-[#718096] py-6">Hidden</p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              {mpView.isParticipant && (
                <button
                  type="button"
                  onClick={() => dispatchMpAction({ type: "new_match" })}
                  className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={onExitGame}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#1E334D] bg-[#0D1523] px-4 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Exit</span>
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ==================== RENDER SINGLE-PLAYER (VS AI BOT) ====================
  if (aiPhase === "selecting") {
    const selectedChar = pendingSelectId
      ? getCharacterById(pendingSelectId)
      : null;

    return (
      <div className="flex-1 min-h-0 flex flex-col gap-2">
        {/* Compact Setup Header */}
        <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-2 sm:px-4 sm:py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <Badge variant="violet">vs AI Bot</Badge>
            <h2 className="text-sm sm:text-base font-black text-[#F4F7FA] truncate">
              {selectedChar
                ? `Selected: ${selectedChar.name}`
                : "Pick Your Secret Character"}
            </h2>
            <span className="hidden md:inline text-xs text-[#718096]">
              · Idea by Daril Tom
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact AI Difficulty Picker */}
            <div className="flex items-center gap-1 rounded-lg border border-[#1E334D] bg-[#0D1523] p-0.5">
              {(["easy", "medium", "hard"] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold capitalize transition-colors cursor-pointer ${
                    difficulty === lvl
                      ? "bg-[#00D6A0] text-[#080D16]"
                      : "text-[#A6B3C5] hover:text-white"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!pendingSelectId}
              onClick={handleStartAiMatch}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3.5 text-xs font-bold text-[#080D16] shadow-md shadow-[#00D6A0]/20 disabled:opacity-40 cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Start Match</span>
            </button>
          </div>
        </div>

        <FindPersonBoard
          mode="selecting"
          characters={boardCharacters}
          myCharacterId={null}
          pendingSelectId={pendingSelectId}
          eliminatedIds={[]}
          canEliminate={false}
          canGuess={false}
          guessMode={false}
          canUndo={false}
          hideSecretCard={false}
          onToggleHideSecret={() => {}}
          onSelectForSetup={(id) => setPendingSelectId(id)}
          onToggleEliminate={() => {}}
          onUndoElimination={() => {}}
          onToggleGuessMode={() => {}}
          onPickGuess={() => {}}
        />
      </div>
    );
  }

  // Active Single-Player Game / Finished Screen
  const myChar = myLocalCharId ? getCharacterById(myLocalCharId) : null;
  const aiChar = revealedAiCharId ? getCharacterById(revealedAiCharId) : null;

  return (
    <div className="flex-1 min-h-0 flex flex-col gap-2">
      {aiPhase === "playing" ? mobileQaPopup : null}
      {/* Compact Status & Turn Bar */}
      <div className="shrink-0 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3 py-1.5 sm:px-4 sm:py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="violet" className="gap-1">
            <Bot className="h-3 w-3" />
            <span>AI · {difficulty.toUpperCase()}</span>
          </Badge>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              aiPhase === "finished"
                ? "bg-[#00D6A0]/20 text-[#00D6A0]"
                : aiTurnOwner === "human"
                  ? "bg-[#00D6A0]/20 text-[#00D6A0] ring-1 ring-[#00D6A0]/40"
                  : "border border-[#1E334D] bg-[#0D1523] text-[#70F0C4]"
            }`}
          >
            {aiPhase === "finished"
              ? aiWinner === "human"
                ? "You Won!"
                : "AI Bot Won"
              : aiTurnOwner === "human"
                ? "Your Turn — Ask or Guess"
                : "AI Bot is thinking..."}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <div className="rounded-lg border border-[#1E334D] bg-[#0D1523] px-2.5 py-1 font-semibold">
            <span className="text-[#F4F7FA]">{localPlayerName}: </span>
            <span className="text-[#00D6A0]">
              {FIND_THE_PERSON_CHARACTERS.length - localEliminatedIds.length} left
            </span>
          </div>
          <div className="rounded-lg border border-[#1E334D] bg-[#0D1523] px-2.5 py-1 font-semibold">
            <span className="text-[#F4F7FA]">AI Bot: </span>
            <span className="text-[#70F0C4]">{aiCandidateIds.length} left</span>
          </div>
        </div>
      </div>

      {/* Non-Scrollable Board + Side Question Panel */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-2.5">
        <div className="lg:col-span-8 min-h-0 flex flex-col">
          <FindPersonBoard
            mode="playing"
            characters={boardCharacters}
            myCharacterId={myLocalCharId}
            eliminatedIds={localEliminatedIds}
            canEliminate={aiPhase === "playing"}
            canGuess={aiPhase === "playing" && aiTurnOwner === "human"}
            guessMode={guessMode}
            canUndo={localUndoStack.length > 0}
            hideSecretCard={hideSecretCard}
            onToggleHideSecret={() => setHideSecretCard((v) => !v)}
            onToggleEliminate={handleLocalToggleEliminate}
            onShuffleBoard={handleShuffleBoard}
            onUndoElimination={handleLocalUndo}
            onToggleGuessMode={() => setGuessMode((v) => !v)}
            onPickGuess={(char) => setGuessCandidate(char)}
          />
        </div>

        <div className="hidden lg:flex lg:col-span-4 min-h-0 flex-col">
          <QuestionPanel
            isMyTurn={aiPhase === "playing" && aiTurnOwner === "human"}
            askedQuestionIds={localAskedIds}
            history={localHistory}
            submitting={aiTurnOwner === "ai"}
            onAskQuestion={handleLocalAskQuestion}
          />
        </div>
      </div>

      {/* Mobile Bottom Bar for Questions & History */}
      <div className="lg:hidden shrink-0 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobilePanelTab("questions")}
          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#00D6A0] via-[#00C8D7] to-[#246BFD] px-3 text-xs font-bold text-[#080D16] cursor-pointer"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>
            {aiTurnOwner === "human" ? "Ask Question" : "AI Thinking..."}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobilePanelTab("history")}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#1E334D] bg-[#101B2B] px-3.5 text-xs font-semibold text-[#F4F7FA] cursor-pointer"
        >
          <History className="h-3.5 w-3.5" />
          <span>History ({localHistory.length})</span>
        </button>
      </div>

      <Dialog
        open={mobilePanelTab !== null}
        onOpenChange={(open) => {
          if (!open) setMobilePanelTab(null);
        }}
      >
        <DialogContent className="max-w-md border-[#1E334D] bg-[#0D1523] p-3 h-[75vh] flex flex-col">
          <DialogHeader className="sr-only">
            <DialogTitle>Questions and History</DialogTitle>
            <DialogDescription>Ask predefined questions or view history</DialogDescription>
          </DialogHeader>
          <div className="flex-1 min-h-0">
            <QuestionPanel
              key={mobilePanelTab || "local-panel"}
              defaultTab={mobilePanelTab || "questions"}
              isMyTurn={aiPhase === "playing" && aiTurnOwner === "human"}
              askedQuestionIds={localAskedIds}
              history={localHistory}
              submitting={aiTurnOwner === "ai"}
              onAskQuestion={(qId) => {
                setMobilePanelTab(null);
                handleLocalAskQuestion(qId);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Guess Confirmation Dialog (Single Player) */}
      <Dialog
        open={Boolean(guessCandidate)}
        onOpenChange={(open) => {
          if (!open) setGuessCandidate(null);
        }}
      >
        <DialogContent className="max-w-sm border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-4">
          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-xl font-black text-center">
              Confirm Final Guess
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              Guessing right wins immediately. If wrong, the AI Bot wins the match!
            </DialogDescription>
          </DialogHeader>

          {guessCandidate && (
            <div className="mx-auto w-32 overflow-hidden rounded-xl border border-[#00D6A0]/60 bg-[#0D1523]">
              <div className="aspect-square p-2">
                <CharacterAvatar character={guessCandidate} />
              </div>
              <div className="border-t border-[#1E334D] py-1.5 text-sm font-bold">
                {guessCandidate.name}
              </div>
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => setGuessCandidate(null)}
              className="flex-1 h-10 rounded-lg border border-[#1E334D] bg-[#0D1523] text-xs font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleLocalConfirmGuess}
              className="flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
            >
              <Target className="h-3.5 w-3.5" />
              <span>Lock Final Guess</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Win / Loss Dialog (Single Player) */}
      <Dialog open={aiPhase === "finished"}>
        <DialogContent className="max-w-md border-[#1E334D] bg-[#101B2B] text-[#F4F7FA] p-6 text-center space-y-5">
          <div
            className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border ${
              aiWinner === "human"
                ? "border-[#00D6A0]/50 bg-[#00D6A0]/15 text-[#00D6A0]"
                : "border-rose-500/40 bg-rose-500/15 text-rose-400"
            }`}
          >
            {aiWinner === "human" ? (
              <Trophy className="h-7 w-7" />
            ) : (
              <ShieldAlert className="h-7 w-7" />
            )}
          </div>

          <DialogHeader className="space-y-1.5 text-center sm:text-center">
            <DialogTitle className="text-2xl font-black text-center">
              {aiWinner === "human"
                ? "Victory! You Found the Person"
                : "AI Bot Won This Match"}
            </DialogTitle>
            <DialogDescription className="text-xs text-center text-[#A6B3C5]">
              {aiWinReason}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: localPlayerName, char: myChar },
              { label: `AI Bot (${difficulty})`, char: aiChar },
            ].map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[#1E334D] bg-[#0D1523] p-3 space-y-2"
              >
                <p className="truncate text-[11px] font-semibold text-[#A6B3C5]">
                  {item.label}
                </p>
                {item.char && (
                  <>
                    <div className="mx-auto h-20 w-20">
                      <CharacterAvatar character={item.char} />
                    </div>
                    <p className="text-sm font-black text-[#F4F7FA]">
                      {item.char.name}
                    </p>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleResetLocalMatch}
              className="w-full sm:flex-1 shrink-0 inline-flex h-11 min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#00D6A0] px-4 text-sm font-semibold text-[#080D16] hover:bg-[#00C8D7] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Play Again</span>
            </button>
            <button
              type="button"
              onClick={onExitGame}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-[#1E334D] bg-[#0D1523] px-4 text-sm font-semibold text-[#F4F7FA] hover:bg-[#121E2E] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Exit</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
