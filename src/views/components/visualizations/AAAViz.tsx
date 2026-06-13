"use client";

import { useCallback, useState } from "react";
import MathCanvas from "./MathCanvas";
import { useDraggableShapes, type DraggableShape } from "./useDraggableShapes";
import { drawCheckerboard, drawAngleArcs, drawSubscriptLabel, toFraction } from "./canvasUtils";

const CANVAS_W = 640;
const CANVAS_H = 400;
const BASE_SIDE = 130;
const SNAP_THRESHOLD = 40;
const ANGLE_COLORS = ["#f87171", "#60a5fa", "#4ade80"] as const;
const STROKE_COLORS = ["rgba(255,255,255,0.9)", "rgba(255,165,60,0.9)"] as const;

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
  angleA: number,
  angleB: number,
  scale: number
): [number, number][] {
  const angleC = 180 - angleA - angleB;
  const sinA = Math.sin(toRad(angleA));
  const sinC = Math.sin(toRad(angleC));
  const bc = BASE_SIDE * scale;
  const ab = (bc / sinA) * sinC;
  const bRad = toRad(angleB);

  const bx = -bc / 2, by = 0;
  const cx2 = bc / 2, cy2 = 0;
  const ax = bx + ab * Math.cos(bRad);
  const ay = by - ab * Math.sin(bRad);

  const centX = (ax + bx + cx2) / 3;
  const centY = (ay + by + cy2) / 3;
  return [
    [ax - centX + cx, ay - centY + cy],
    [bx - centX + cx, by - centY + cy],
    [cx2 - centX + cx, cy2 - centY + cy],
  ];
}

function drawTriangle(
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

  verts.forEach((v, i) => {
    const prev = verts[(i + verts.length - 1) % verts.length];
    const next = verts[(i + 1) % verts.length];
    drawAngleArcs(ctx, v, prev, next, 18, i + 1, ANGLE_COLORS[i]);
  });

  const offsets: [number, number][] = [[-6, -14], [-20, 18], [8, 18]];
  verts.forEach((v, i) => {
    drawSubscriptLabel(ctx, ["A", "B", "C"][i], sub, v[0] + offsets[i][0], v[1] + offsets[i][1], ANGLE_COLORS[i]);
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

export default function AAAViz() {
  const [angleA, setAngleA] = useState(50);
  const [angleB, setAngleB] = useState(70);

  const actualB = Math.min(angleB, 159 - angleA);
  const angleC = 180 - angleA - actualB;

  const { shapes, updateShape, canvasHandlers, isDragging, isSnapped, pan } =
    useDraggableShapes<TriangleShape>(
      INITIAL_SHAPES,
      (s) => getVertices(s.cx, s.cy, angleA, actualB, s.scale),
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
        drawTriangle(
          ctx,
          getVertices(s.cx, s.cy, angleA, actualB, s.scale),
          s.label,
          STROKE_COLORS[i],
          String(i + 1)
        )
      );
      ctx.restore();
    },
    [shapes, angleA, actualB, isSnapped, pan]
  );

  const toolbar = (
    <>
      <label className="flex items-center gap-2 text-xs text-[#999]">
        <span className="w-6 text-right">∠A</span>
        <input
          type="range" min={20} max={120} step={1} value={angleA}
          onChange={(e) => {
            const a = Number(e.target.value);
            setAngleA(a);
            if (angleB > 159 - a) setAngleB(159 - a);
          }}
          className="w-24 accent-red-400"
        />
        <span className="w-8 text-red-400 font-mono">{angleA}°</span>
      </label>

      <label className="flex items-center gap-2 text-xs text-[#999]">
        <span className="w-6 text-right">∠B</span>
        <input
          type="range" min={20} max={159 - angleA} step={1} value={actualB}
          onChange={(e) => setAngleB(Number(e.target.value))}
          className="w-24 accent-blue-400"
        />
        <span className="w-8 text-blue-400 font-mono">{actualB}°</span>
      </label>

      <label className="flex items-center gap-2 text-xs text-[#999]">
        <span className="whitespace-nowrap">Scale △ 2</span>
        <input
          type="range" min={0.4} max={2.2} step={0.05} value={tri2.scale}
          onChange={(e) => {
            updateShape("t2", { scale: parseFloat(e.target.value) });
          }}
          className="w-24 accent-orange-500"
        />
        <span className="w-8 text-orange-400 font-mono">{toFraction(tri2.scale)}×</span>
      </label>

      <div className="flex items-center gap-3 ml-2">
        {[
          { lbl: "A", color: ANGLE_COLORS[0], deg: angleA },
          { lbl: "B", color: ANGLE_COLORS[1], deg: actualB },
          { lbl: "C", color: ANGLE_COLORS[2], deg: angleC },
        ].map(({ lbl, color, deg }) => (
          <span key={lbl} className="flex items-center gap-1.5 text-xs text-[#aaa]">
            <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: color }} />
            {lbl} = {deg}°
          </span>
        ))}
      </div>
    </>
  );

  const statusBar = isSnapped ? (
    <>
      <span className="text-yellow-400 font-semibold">SNAPPED</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#aaa]">angles aligned — white = △ 1, orange = △ 2</span>
    </>
  ) : (
    <>
      <span className="text-[#888]">A={angleA}° B={actualB}° C={angleC}°</span>
      <span className="text-[#444] mx-1">|</span>
      <span>matching angles → always similar</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#666]">drag close to snap</span>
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
