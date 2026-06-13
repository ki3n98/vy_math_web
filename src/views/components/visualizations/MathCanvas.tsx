"use client";

import { useRef, useEffect } from "react";
import type React from "react";

interface CanvasHandlers {
  onMouseDown: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseMove: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseUp: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseLeave: React.MouseEventHandler<HTMLCanvasElement>;
}

interface MathCanvasProps {
  width: number;
  height: number;
  // Wrap in useCallback with the correct deps — MathCanvas redraws whenever this changes
  onDraw: (ctx: CanvasRenderingContext2D) => void;
  canvasHandlers: CanvasHandlers;
  isDragging: boolean;
  toolbar?: React.ReactNode;
  statusBar?: React.ReactNode;
  className?: string;
}

export default function MathCanvas({
  width,
  height,
  onDraw,
  canvasHandlers,
  isDragging,
  toolbar,
  statusBar,
  className,
}: MathCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    onDraw(ctx);
  }, [onDraw]);

  return (
    <div className={`rounded-xl overflow-hidden border border-[#3d3d3d] shadow-2xl bg-[#1a1a1a] select-none flex flex-col${className ? ` ${className}` : ""}`}>
      {toolbar && (
        <div className="px-4 py-2.5 border-b border-[#3d3d3d] flex items-center gap-6 flex-wrap bg-[#1a1a1a]">
          {toolbar}
        </div>
      )}
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block w-full flex-1 min-h-0"
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
        {...canvasHandlers}
      />
      {statusBar && (
        <div className="px-4 py-2 border-t border-[#3d3d3d] flex items-center gap-2 text-xs text-[#666] bg-[#161616]">
          {statusBar}
        </div>
      )}
    </div>
  );
}
