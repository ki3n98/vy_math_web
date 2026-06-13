"use client";

import { useCallback } from "react";
import MathCanvas from "./MathCanvas";
import { useDraggableShapes, type DraggableShape } from "./useDraggableShapes";
import { drawCheckerboard, drawSideTicks, drawSubscriptLabel, toFraction } from "./canvasUtils";

const CANVAS_W = 640;
const CANVAS_H = 400;
const BASE_SIDE = 130;
const SNAP_THRESHOLD = 40;
const ANGLE_COLORS = ["#f87171", "#60a5fa", "#4ade80"] as const;
const ANGLE_LABELS = ["A  50°", "B  70°", "C  60°"] as const;
// Different stroke colors let the two triangles stay readable when overlapping
const STROKE_COLORS = ["rgba(255,255,255,0.9)", "rgba(255,165,60,0.9)"] as const;

interface TriangleShape extends DraggableShape {
  scale: number;
  label: string;
}

function rawVertices(scale: number): { verts: [number, number][]; centX: number; centY: number } {
  const bc = BASE_SIDE * scale;
  const sinA = Math.sin((50 * Math.PI) / 180);
  const sinC = Math.sin((60 * Math.PI) / 180);
  const ab = (bc / sinA) * sinC;
  const angleB = (70 * Math.PI) / 180;

  const bx = -bc / 2, by = 0;
  const cx2 = bc / 2, cy2 = 0;
  const ax = bx + ab * Math.cos(angleB);
  const ay = by - ab * Math.sin(angleB);

  const centX = (ax + bx + cx2) / 3;
  const centY = (ay + by + cy2) / 3;
  return { verts: [[ax, ay], [bx, by], [cx2, cy2]], centX, centY };
}

// Returns C's offset from the centroid at the given scale
function cOffset(scale: number): [number, number] {
  const { verts, centX, centY } = rawVertices(scale);
  return [verts[2][0] - centX, verts[2][1] - centY];
}

function getVertices(cx: number, cy: number, scale: number): [number, number][] {
  const { verts, centX, centY } = rawVertices(scale);
  const dx = cx - centX, dy = cy - centY;
  return verts.map(([x, y]) => [x + dx, y + dy]) as [number, number][];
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

  ([
    [1, 2, 1, ANGLE_COLORS[0]],
    [0, 2, 2, ANGLE_COLORS[1]],
    [0, 1, 3, ANGLE_COLORS[2]],
  ] as [number, number, number, string][]).forEach(([i1, i2, count, color]) => {
    drawSideTicks(ctx, verts[i1], verts[i2], count, color);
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
  // Outer glow ring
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

export default function SimilarAnglesViz() {
  const { shapes, updateShape, canvasHandlers, isDragging, isSnapped, pan } =
    useDraggableShapes<TriangleShape>(
      INITIAL_SHAPES,
      (s) => getVertices(s.cx, s.cy, s.scale),
      {
        snapThreshold: SNAP_THRESHOLD,
        getSnapPoint: (s) => getVertices(s.cx, s.cy, s.scale)[2],
      }
    );

  const tri2 = shapes.find((s) => s.id === "t2")!;

  const onDraw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawCheckerboard(ctx, CANVAS_W, CANVAS_H);
      ctx.save();
      ctx.translate(pan.x, pan.y);
      if (isSnapped) {
        const [gx, gy] = getVertices(shapes[0].cx, shapes[0].cy, shapes[0].scale)[2];
        drawSnapGlow(ctx, gx, gy);
      }
      shapes.forEach((s, i) =>
        drawTriangle(
          ctx,
          getVertices(s.cx, s.cy, s.scale),
          s.label,
          STROKE_COLORS[i],
          String(i + 1)
        )
      );
      ctx.restore();
    },
    [shapes, isSnapped, pan]
  );

  const toolbar = (
    <>
      <label className="flex items-center gap-3 text-xs text-[#999]">
        <span className="whitespace-nowrap">Scale △ 2</span>
        <input
          type="range"
          min={0.4}
          max={2.2}
          step={0.05}
          value={tri2.scale}
          onChange={(e) => {
            const newScale = parseFloat(e.target.value);
            // Current C position in canvas space
            const [cOffX, cOffY] = cOffset(tri2.scale);
            const cX = tri2.cx + cOffX;
            const cY = tri2.cy + cOffY;
            // New centroid so that C stays fixed while triangle scales
            const [newCOffX, newCOffY] = cOffset(newScale);
            updateShape("t2", { scale: newScale, cx: cX - newCOffX, cy: cY - newCOffY });
          }}
          className="w-28 accent-orange-500"
        />
        <span className="w-8 text-orange-400 font-mono">{toFraction(tri2.scale)}×</span>
      </label>

      <div className="flex items-center gap-4 ml-2">
        {ANGLE_LABELS.map((name, i) => (
          <span key={name} className="flex items-center gap-1.5 text-xs text-[#aaa]">
            <span
              className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: ANGLE_COLORS[i] }}
            />
            {name}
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
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#888]">scale</span>
      <span className="font-mono text-orange-400">{toFraction(tri2.scale)}×</span>
    </>
  ) : (
    <>
      <span className="text-[#888]">scale factor</span>
      <span className="font-mono text-orange-400">{toFraction(tri2.scale)}×</span>
      <span className="text-[#444] mx-1">|</span>
      <span>drag triangles to reposition</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#666]">drag close to snap together</span>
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
