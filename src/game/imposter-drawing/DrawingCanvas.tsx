"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Eraser,
  Pencil,
  RotateCcw,
  Send,
  Trash2,
  X,
} from "lucide-react";
import type { DrawingStroke } from "@/game/imposter-drawing/types";

const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 420;
const LIVE_EMIT_INTERVAL_MS = 55;

const BRUSH_SIZES = [
  { label: "S", size: 3 },
  { label: "M", size: 7 },
  { label: "L", size: 13 },
  { label: "XL", size: 22 },
] as const;

interface Point {
  x: number;
  y: number;
}

interface DrawingCanvasProps {
  baseImageUrl?: string | null;
  assignedColor?: string;
  assignedColorName?: string;
  readOnly?: boolean;
  liveStrokes?: DrawingStroke[];
  disabled?: boolean;
  submitting?: boolean;
  onLiveStrokesChange?: (strokes: DrawingStroke[]) => void;
  onSubmit?: (imageData: string) => void;
}

export function DrawingCanvas({
  baseImageUrl = null,
  assignedColor = "#F97316",
  assignedColorName = "Orange",
  readOnly = false,
  liveStrokes = [],
  disabled = false,
  submitting = false,
  onLiveStrokesChange,
  onSubmit,
}: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const baseImageRef = useRef<HTMLImageElement | null>(null);
  const strokesRef = useRef<DrawingStroke[]>([]);
  const activeStrokeRef = useRef<DrawingStroke | null>(null);
  const lastLiveEmitAtRef = useRef<number>(0);

  const [tool, setTool] = useState<"pen" | "eraser">("pen");
  const [brushSize, setBrushSize] = useState<number>(7);
  const [strokeCount, setStrokeCount] = useState(0);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const emitLivePreview = useCallback(
    (force = false) => {
      if (readOnly || !onLiveStrokesChange) return;
      const now = Date.now();
      if (!force && now - lastLiveEmitAtRef.current < LIVE_EMIT_INTERVAL_MS) {
        return;
      }
      lastLiveEmitAtRef.current = now;
      const snapshot = activeStrokeRef.current
        ? [...strokesRef.current, activeStrokeRef.current]
        : [...strokesRef.current];
      onLiveStrokesChange(snapshot);
    },
    [readOnly, onLiveStrokesChange]
  );

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (baseImageRef.current && baseImageRef.current.complete) {
      ctx.drawImage(baseImageRef.current, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }

    const allStrokes = readOnly
      ? liveStrokes
      : activeStrokeRef.current
        ? [...strokesRef.current, activeStrokeRef.current]
        : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = stroke.tool === "eraser" ? "#FFFFFF" : stroke.color;
      ctx.fillStyle = stroke.tool === "eraser" ? "#FFFFFF" : stroke.color;
      ctx.lineWidth = stroke.size;

      if (stroke.points.length === 1) {
        const pt = stroke.points[0];
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, stroke.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length; i += 1) {
          ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }, [readOnly, liveStrokes]);

  useEffect(() => {
    if (!baseImageUrl) {
      baseImageRef.current = null;
      redrawCanvas();
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      baseImageRef.current = img;
      redrawCanvas();
    };
    img.src = baseImageUrl;
    return () => {
      cancelled = true;
    };
  }, [baseImageUrl, redrawCanvas]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: Math.round(Math.max(0, Math.min(CANVAS_WIDTH, (e.clientX - rect.left) * scaleX))),
      y: Math.round(Math.max(0, Math.min(CANVAS_HEIGHT, (e.clientY - rect.top) * scaleY))),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || disabled || submitting || confirmClearOpen) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const point = toCanvasPoint(e);
    activeStrokeRef.current = {
      tool,
      color: assignedColor,
      size: brushSize,
      points: [point],
    };
    redrawCanvas();
    emitLivePreview(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || !activeStrokeRef.current || disabled || submitting) return;
    e.preventDefault();
    const point = toCanvasPoint(e);
    activeStrokeRef.current.points.push(point);
    redrawCanvas();
    emitLivePreview(false);
  };

  const finalizeActiveStroke = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (readOnly || !activeStrokeRef.current) return;
    if (e && e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    activeStrokeRef.current = null;
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
    emitLivePreview(true);
  };

  const handleUndo = () => {
    if (readOnly || disabled || submitting || strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redrawCanvas();
    emitLivePreview(true);
  };

  const handleConfirmClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setConfirmClearOpen(false);
    redrawCanvas();
    emitLivePreview(true);
  };

  const handleSubmit = () => {
    if (readOnly || disabled || submitting || strokeCount === 0 || !onSubmit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dataUrl = canvas.toDataURL("image/webp", 0.85);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/png");
    }
    onSubmit(dataUrl);
  };

  const locked = readOnly || disabled || submitting;

  return (
    <div className="flex flex-col gap-2 min-h-0 flex-1">
      {!readOnly && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/10 bg-[#151D33] px-2.5 py-2">
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-extrabold"
              style={{
                borderColor: assignedColor,
                backgroundColor: `${assignedColor}22`,
                color: assignedColor,
              }}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: assignedColor }}
              />
              <span>{assignedColorName}</span>
            </span>

            <button
              type="button"
              disabled={locked}
              onClick={() => setTool("pen")}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                tool === "pen"
                  ? "bg-[#8B5CF6] text-white shadow-sm"
                  : "border border-white/10 bg-[#0B1020] text-[#94A3B8] hover:text-white"
              }`}
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Draw</span>
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => setTool("eraser")}
              className={`inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                tool === "eraser"
                  ? "bg-[#22D3EE] text-[#0B1020] shadow-sm"
                  : "border border-white/10 bg-[#0B1020] text-[#94A3B8] hover:text-white"
              }`}
            >
              <Eraser className="h-3.5 w-3.5" />
              <span>Eraser</span>
            </button>
          </div>

          {/* Brush Size Selector */}
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1020] p-1">
            {BRUSH_SIZES.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={locked}
                onClick={() => setBrushSize(item.size)}
                title={`Brush size ${item.label}`}
                className={`h-6 w-7 rounded text-[10px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                  brushSize === item.size
                    ? "bg-[#8B5CF6] text-white"
                    : "text-[#94A3B8] hover:text-white"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Undo & Clear Controls */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={locked || strokeCount === 0}
              onClick={handleUndo}
              title="Undo last stroke"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 bg-[#0B1020] px-2.5 text-xs font-semibold text-[#F8FAFC] hover:border-[#A78BFA]/50 disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              disabled={locked || strokeCount === 0}
              onClick={() => setConfirmClearOpen(true)}
              title="Clear your turn strokes"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/12 px-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          </div>
        </div>
      )}

      {/* Pure White Canvas Container (Touch/Stylus/Mouse with zero page scroll) */}
      <div className="relative flex-1 min-h-[210px] flex items-center justify-center rounded-2xl border-2 border-[#8B5CF6]/45 bg-white shadow-xl overflow-hidden">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          style={{ touchAction: readOnly ? "auto" : "none" }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finalizeActiveStroke}
          onPointerCancel={finalizeActiveStroke}
          onLostPointerCapture={() => finalizeActiveStroke()}
          className={`h-full w-full max-h-full max-w-full object-contain bg-white ${
            readOnly
              ? "cursor-default"
              : locked
                ? "cursor-not-allowed opacity-90"
                : "cursor-crosshair"
          }`}
        />

        {/* Clear Canvas Confirmation Overlay */}
        {!readOnly && confirmClearOpen && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0B1020]/85 p-4 backdrop-blur-sm">
            <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#151D33] p-4 text-center space-y-3 shadow-2xl">
              <p className="text-sm font-bold text-[#F8FAFC]">
                Clear your strokes from this turn?
              </p>
              <p className="text-xs text-[#94A3B8]">
                {baseImageUrl
                  ? "This erases only what you drew this turn and keeps the existing shared picture."
                  : "This erases all strokes on your canvas for this turn."}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmClearOpen(false)}
                  className="flex-1 inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-white/15 bg-[#0B1020] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Keep</span>
                </button>
                <button
                  type="button"
                  onClick={handleConfirmClear}
                  className="flex-1 inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Yes, Clear</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {!readOnly && (
        <button
          type="button"
          disabled={locked || strokeCount === 0}
          onClick={handleSubmit}
          className="shrink-0 w-full inline-flex h-10 sm:h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] px-4 text-sm font-extrabold text-white shadow-lg shadow-[#8B5CF6]/25 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="h-4 w-4" />
          <span>
            {submitting
              ? "Submitting..."
              : strokeCount === 0
                ? "Draw on the canvas to submit"
                : "Submit Drawing"}
          </span>
        </button>
      )}
    </div>
  );
}
