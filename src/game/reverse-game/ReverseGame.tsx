"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Mic,
  Square,
  Play,
  RotateCcw,
  Volume2,
  AlertCircle,
  Sparkles,
} from "lucide-react";

type AudioPhase = "idle" | "recording" | "ready" | "playing_original" | "playing_reversed";

function createReversedBuffer(
  ctx: AudioContext,
  source: AudioBuffer
): AudioBuffer {
  const reversed = ctx.createBuffer(
    source.numberOfChannels,
    source.length,
    source.sampleRate
  );
  for (let ch = 0; ch < source.numberOfChannels; ch += 1) {
    const input = source.getChannelData(ch);
    const output = reversed.getChannelData(ch);
    const len = input.length;
    for (let i = 0; i < len; i += 1) {
      output[i] = input[len - 1 - i];
    }
  }
  return reversed;
}

function extractWaveformPeaks(buffer: AudioBuffer, bars = 44): number[] {
  const channel = buffer.getChannelData(0);
  const blockSize = Math.max(1, Math.floor(channel.length / bars));
  const peaks: number[] = [];
  for (let i = 0; i < bars; i += 1) {
    const start = i * blockSize;
    const end = Math.min(channel.length, start + blockSize);
    let max = 0;
    for (let j = start; j < end; j += 1) {
      const abs = Math.abs(channel[j]);
      if (abs > max) max = abs;
    }
    peaks.push(Math.max(0.12, Math.min(1, max * 1.4)));
  }
  return peaks;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(1).padStart(4, "0");
  return `${String(mins).padStart(2, "0")}:${secs}`;
}

export function ReverseGame() {
  const [phase, setPhase] = useState<AudioPhase>("idle");
  const [durationSec, setDurationSec] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const originalBufferRef = useRef<AudioBuffer | null>(null);
  const reversedBufferRef = useRef<AudioBuffer | null>(null);
  const activeSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const progressRafRef = useRef<number | null>(null);
  const recStartedAtRef = useRef<number>(0);

  const stopPlaybackOnly = useCallback(() => {
    if (progressRafRef.current !== null) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
    if (activeSourceRef.current) {
      try {
        activeSourceRef.current.onended = null;
        activeSourceRef.current.stop();
      } catch {
        // Ignore already-stopped source
      }
      activeSourceRef.current = null;
    }
    setPlayProgress(0);
  }, []);

  const stopAllMedia = useCallback(() => {
    stopPlaybackOnly();
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      try {
        recorderRef.current.stop();
      } catch {
        // Ignore
      }
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, [stopPlaybackOnly]);

  useEffect(() => {
    return () => {
      stopAllMedia();
      if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopAllMedia]);

  const ensureAudioContext = useCallback(async (): Promise<AudioContext> => {
    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  }, []);

  const handleToggleRecord = async () => {
    setError(null);

    if (phase === "recording") {
      if (recTimerRef.current) {
        clearInterval(recTimerRef.current);
        recTimerRef.current = null;
      }
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      return;
    }

    stopPlaybackOnly();

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError("Microphone recording is not supported in this browser.");
      return;
    }

    try {
      const ctx = await ensureAudioContext();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        if (streamRef.current) {
          for (const t of streamRef.current.getTracks()) t.stop();
          streamRef.current = null;
        }
        try {
          const blob = new Blob(chunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          const arrBuf = await blob.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arrBuf);
          originalBufferRef.current = decoded;
          reversedBufferRef.current = createReversedBuffer(ctx, decoded);
          setPeaks(extractWaveformPeaks(decoded));
          setDurationSec(decoded.duration);
          setPhase("ready");
        } catch {
          setError("Could not process recorded audio. Try recording again.");
          setPhase("idle");
        }
      };

      recorderRef.current = recorder;
      recStartedAtRef.current = performance.now();
      setDurationSec(0);
      setPeaks([]);
      setPhase("recording");
      recorder.start();

      recTimerRef.current = setInterval(() => {
        const elapsed = (performance.now() - recStartedAtRef.current) / 1000;
        setDurationSec(elapsed);
        if (elapsed >= 15) {
          if (recTimerRef.current) {
            clearInterval(recTimerRef.current);
            recTimerRef.current = null;
          }
          if (recorder.state !== "inactive") {
            recorder.stop();
          }
        }
      }, 100);
    } catch {
      setError(
        "Microphone access denied. Allow microphone permission to record."
      );
      setPhase("idle");
    }
  };

  const playBuffer = async (target: "original" | "reversed") => {
    setError(null);
    const desiredPhase =
      target === "original" ? "playing_original" : "playing_reversed";

    if (phase === desiredPhase) {
      stopPlaybackOnly();
      setPhase("ready");
      return;
    }

    const buffer =
      target === "original"
        ? originalBufferRef.current
        : reversedBufferRef.current;

    if (!buffer) return;

    stopPlaybackOnly();
    const ctx = await ensureAudioContext();
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const startedAt = performance.now();
    const totalMs = Math.max(100, buffer.duration * 1000);

    const tick = () => {
      const elapsed = performance.now() - startedAt;
      const pct = Math.min(1, elapsed / totalMs);
      setPlayProgress(pct);
      if (pct < 1 && activeSourceRef.current === source) {
        progressRafRef.current = requestAnimationFrame(tick);
      }
    };

    source.onended = () => {
      if (activeSourceRef.current === source) {
        activeSourceRef.current = null;
        if (progressRafRef.current !== null) {
          cancelAnimationFrame(progressRafRef.current);
          progressRafRef.current = null;
        }
        setPlayProgress(0);
        setPhase("ready");
      }
    };

    activeSourceRef.current = source;
    setPhase(desiredPhase);
    source.start(0);
    progressRafRef.current = requestAnimationFrame(tick);
  };

  const handleReset = () => {
    stopAllMedia();
    originalBufferRef.current = null;
    reversedBufferRef.current = null;
    setPeaks([]);
    setDurationSec(0);
    setError(null);
    setPhase("idle");
  };

  const hasRecording =
    phase === "ready" ||
    phase === "playing_original" ||
    phase === "playing_reversed";

  const displayedPeaks =
    phase === "playing_reversed" ? [...peaks].reverse() : peaks;

  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="rounded-2xl border border-[#302442] bg-[#17102B] p-6 sm:p-8 shadow-2xl shadow-black/60 space-y-6">
        {/* Top Status Strip */}
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#302442] bg-[#110D20] px-3.5 py-1.5 text-xs font-semibold text-[#C4A7FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#A855F7]" />
            <span>Single Player · Reverse Voice Studio</span>
          </span>

          {hasRecording && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#302442] bg-[#110D20] px-3 py-1.5 text-xs font-semibold text-[#A69BBE] hover:text-[#F5F0FF] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-[#F16B80]/40 bg-[#F16B80]/10 px-4 py-3 text-xs text-[#F16B80]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Waveform & Telemetry Box */}
        <div className="rounded-2xl border border-[#302442] bg-[#110D20] p-5 space-y-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#A69BBE]">
              {phase === "idle" && "Tap REC to capture your voice or sound"}
              {phase === "recording" && "Recording audio... tap Stop when done"}
              {phase === "ready" && "Audio ready — play Original or Reversed"}
              {phase === "playing_original" && "Playing Original Audio"}
              {phase === "playing_reversed" && "Playing Reversed Audio"}
            </span>
            <span className="font-mono font-bold text-[#F5F0FF]">
              {formatDuration(durationSec)}
            </span>
          </div>

          {/* Waveform Bars */}
          <div className="h-24 flex items-center justify-center gap-1 rounded-xl border border-[#302442]/70 bg-[#0B0718] px-3 overflow-hidden">
            {phase === "idle" ? (
              <div className="flex items-center gap-2 text-xs text-[#716783]">
                <Volume2 className="h-4 w-4" />
                <span>Waiting for microphone input (max 15s)</span>
              </div>
            ) : phase === "recording" ? (
              <div className="flex items-center gap-1.5">
                {Array.from({ length: 24 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-1.5 rounded-full bg-[#F16B80] animate-pulse"
                    style={{
                      height: `${18 + ((i * 19) % 48)}px`,
                      animationDelay: `${(i % 6) * 100}ms`,
                    }}
                  />
                ))}
              </div>
            ) : (
              displayedPeaks.map((p, idx) => {
                const ratio = idx / Math.max(1, displayedPeaks.length - 1);
                const isActive =
                  (phase === "playing_original" ||
                    phase === "playing_reversed") &&
                  ratio <= playProgress;

                const barColor =
                  phase === "playing_reversed"
                    ? isActive
                      ? "bg-[#38BDF8]"
                      : "bg-[#302442]"
                    : isActive
                      ? "bg-[#A855F7]"
                      : "bg-[#302442]";

                return (
                  <span
                    key={idx}
                    className={`w-1.5 rounded-full transition-colors ${barColor}`}
                    style={{ height: `${Math.round(p * 72)}px` }}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* The Three Core Buttons: REC, Play (Original), Play (Reversed) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Button 1: REC */}
          <button
            type="button"
            onClick={handleToggleRecord}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 px-4 font-bold transition-all cursor-pointer ${
              phase === "recording"
                ? "border-[#F16B80] bg-[#F16B80]/20 text-[#F16B80] shadow-lg shadow-[#F16B80]/20"
                : "border-[#F16B80]/40 bg-[#21183A] text-[#F5F0FF] hover:border-[#F16B80] hover:bg-[#F16B80]/15"
            }`}
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full ${
                phase === "recording"
                  ? "bg-[#F16B80] text-white animate-pulse"
                  : "bg-[#F16B80]/20 text-[#F16B80]"
              }`}
            >
              {phase === "recording" ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </div>
            <span className="text-sm">
              {phase === "recording" ? "Stop REC" : "REC"}
            </span>
          </button>

          {/* Button 2: Play (Original) */}
          <button
            type="button"
            disabled={!hasRecording}
            onClick={() => playBuffer("original")}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 px-4 font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
              phase === "playing_original"
                ? "border-[#A855F7] bg-[#A855F7]/25 text-[#F5F0FF] shadow-lg shadow-[#A855F7]/20"
                : "border-[#302442] bg-[#21183A] text-[#F5F0FF] hover:border-[#A855F7] hover:bg-[#2B204A]"
            }`}
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full ${
                phase === "playing_original"
                  ? "bg-[#A855F7] text-white"
                  : "bg-[#A855F7]/20 text-[#C4A7FF]"
              }`}
            >
              {phase === "playing_original" ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5" />
              )}
            </div>
            <span className="text-sm">Play (Original)</span>
          </button>

          {/* Button 3: Play (Reversed) */}
          <button
            type="button"
            disabled={!hasRecording}
            onClick={() => playBuffer("reversed")}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border py-5 px-4 font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
              phase === "playing_reversed"
                ? "border-[#38BDF8] bg-[#38BDF8]/20 text-[#F5F0FF] shadow-lg shadow-[#38BDF8]/20"
                : "border-[#302442] bg-[#21183A] text-[#F5F0FF] hover:border-[#38BDF8] hover:bg-[#1E2540]"
            }`}
          >
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-full ${
                phase === "playing_reversed"
                  ? "bg-[#38BDF8] text-[#0B0718]"
                  : "bg-[#38BDF8]/20 text-[#38BDF8]"
              }`}
            >
              {phase === "playing_reversed" ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-5 w-5 fill-current ml-0.5 rotate-180" />
              )}
            </div>
            <span className="text-sm">Play (Reversed)</span>
          </button>
        </div>
      </div>
    </div>
  );
}
