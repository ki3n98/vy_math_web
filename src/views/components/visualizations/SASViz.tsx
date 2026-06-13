"use client";

import { useCallback, useState } from "react";
import MathCanvas from "./MathCanvas";
import { useDraggableShapes, type DraggableShape } from "./useDraggableShapes";
import { drawCheckerboard, drawAngleArcs, drawSideTicks, drawSubscriptLabel, toFraction } from "./canvasUtils";

const CANVAS_W = 640;
const CANVAS_H = 400;
const SIDE_A = 90;   // length of side AB at scale 1
const SIDE_B = 120;  // length of side AC at scale 1
const SNAP_THRESHOLD = 40;
const STROKE_COLORS = ["rgba(255,255,255,0.9)", "rgba(255,165,60,0.9)"] as const;
// Gold for the included angle at A; blue and green for B and C
const ARC_COLORS = ["#fbbf24", "#60a5fa", "#4ade80"] as const;

interface TriangleShape extends DraggableShape {
  scale: number;
  label: string;
}

function toRad(deg: number) {
  return (deg * Math.PI) / 180;
}

function getVertices(
  cx: number,
  cy: number,
  angleDeg: number,
  scale: number
): [number, number][] {
  const s1 = SIDE_A * scale;
  const s2 = SIDE_B * scale;
  const angle = toRad(angleDeg);

  // A at origin (holds the included angle), B along x-axis, C at angle from A
  const ax = 0, ay = 0;
  const bx = s1, by = 0;
  const cx2 = s2 * Math.cos(angle);
  const cy2 = -s2 * Math.sin(angle); // negative y = upward in canvas

  const centX = (ax + bx + cx2) / 3;
  const centY = (ay + by + cy2) / 3;
  return [
    [ax - centX + cx, ay - centY + cy],
    [bx - centX + cx, by - centY + cy],
    [cx2 - centX + cx, cy2 - centY + cy],
  ];
}

function drawSASTriangle(
  ctx: CanvasRenderingContext2D,
  verts: [number, number][],
  label: string,
  strokeColor: string,
  sub: string
) {
  ctx.beginPath();
  ctx.moveTo(verts[0][0], verts[0][1]);
  verts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 200, 120, 0.07)";
  ctx.fill();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  // Angle arcs — count = i+1 (1 arc for A, 2 for B, 3 for C); A uses a larger base radius
  const arcBaseRadii = [22, 16, 16] as const;
  verts.forEach((v, i) => {
    const prev = verts[(i + verts.length - 1) % verts.length];
    const next = verts[(i + 1) % verts.length];
    drawAngleArcs(ctx, v, prev, next, arcBaseRadii[i], i + 1, ARC_COLORS[i]);
  });

  ([
    [1, 2, 1, ARC_COLORS[0]],
    [0, 2, 2, ARC_COLORS[1]],
    [0, 1, 3, ARC_COLORS[2]],
  ] as [number, number, number, string][]).forEach(([i1, i2, count, color]) => {
    drawSideTicks(ctx, verts[i1], verts[i2], count, color);
  });

  const offsets: [number, number][] = [[-16, 10], [8, 14], [6, -12]];
  verts.forEach((v, i) => {
    drawSubscriptLabel(ctx, ["A", "B", "C"][i], sub, v[0] + offsets[i][0], v[1] + offsets[i][1], ARC_COLORS[i]);
  });

  const centX = verts.reduce((s, v) => s + v[0], 0) / 3;
  const centY = verts.reduce((s, v) => s + v[1], 0) / 3;
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.25)";
  ctx.textAlign = "center";
  ctx.fillText(label, centX, centY + 5);
  ctx.textAlign = "left";
}

function drawSnapGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.shadowBlur = 24;
  ctx.shadowColor = "rgba(255, 190, 50, 0.9)";
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
  ctx.strokeStyle = "rgba(255, 190, 50, 0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

const INITIAL_SHAPES: TriangleShape[] = [
  { id: "t1", cx: 175, cy: 200, scale: 1.0, label: "△ 1" },
  { id: "t2", cx: 470, cy: 200, scale: 1.0, label: "△ 2" },
];

export default function SASViz() {
  const [includedAngle, setIncludedAngle] = useState(60);

  const { shapes, updateShape, canvasHandlers, isDragging, isSnapped, pan } =
    useDraggableShapes<TriangleShape>(
      INITIAL_SHAPES,
      (s) => getVertices(s.cx, s.cy, includedAngle, s.scale),
      { snapThreshold: SNAP_THRESHOLD }
    );

  const tri2 = shapes.find((s) => s.id === "t2")!;

  const onDraw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawCheckerboard(ctx, CANVAS_W, CANVAS_H);
      ctx.save();
      ctx.translate(pan.x, pan.y);
      if (isSnapped) drawSnapGlow(ctx, shapes[0].cx, shapes[0].cy);
      shapes.forEach((s, i) =>
        drawSASTriangle(
          ctx,
          getVertices(s.cx, s.cy, includedAngle, s.scale),
          s.label,
          STROKE_COLORS[i],
          String(i + 1)
        )
      );
      ctx.restore();
    },
    [shapes, includedAngle, isSnapped, pan]
  );

  const toolbar = (
    <>
      <label className="flex items-center gap-2 text-xs text-[#999]">
        <span className="whitespace-nowrap">∠ A (included)</span>
        <input
          type="range" min={20} max={140} step={1} value={includedAngle}
          onChange={(e) => setIncludedAngle(Number(e.target.value))}
          className="w-28 accent-yellow-400"
        />
        <span className="w-8 text-yellow-400 font-mono">{includedAngle}°</span>
      </label>

      <label className="flex items-center gap-2 text-xs text-[#999]">
        <span className="whitespace-nowrap">Scale △ 2</span>
        <input
          type="range" min={0.4} max={2.2} step={0.05} value={tri2.scale}
          onChange={(e) => updateShape("t2", { scale: parseFloat(e.target.value) })}
          className="w-24 accent-orange-500"
        />
        <span className="w-8 text-orange-400 font-mono">{toFraction(tri2.scale)}×</span>
      </label>

      <div className="flex items-center gap-3 ml-2">
        {[
          { lbl: "A (included)", color: ARC_COLORS[0] },
          { lbl: "B", color: ARC_COLORS[1] },
          { lbl: "C", color: ARC_COLORS[2] },
        ].map(({ lbl, color }) => (
          <span key={lbl} className="flex items-center gap-1.5 text-xs text-[#aaa]">
            <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
            {lbl}
          </span>
        ))}
      </div>
    </>
  );

  const statusBar = isSnapped ? (
    <>
      <span className="text-yellow-400 font-semibold">SNAPPED</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#aaa]">SAS aligned — white = △ 1, orange = △ 2</span>
    </>
  ) : (
    <>
      <span className="text-[#888]">∠ A = {includedAngle}°</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="font-mono text-orange-400">{toFraction(tri2.scale)}×</span>
      <span className="text-[#444] mx-1">|</span>
      <span>equal angle + proportional sides → similar</span>
    </>
  );

  return (
    <MathCanvas
      width={CANVAS_W}
      height={CANVAS_H}
      onDraw={onDraw}
      canvasHandlers={canvasHandlers}
      isDragging={isDragging}
      toolbar={toolbar}
      statusBar={statusBar}
      className="flex-1"
    />
  );
}
