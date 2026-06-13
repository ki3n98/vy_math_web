"use client";

import { useCallback, useState } from "react";
import MathCanvas from "./MathCanvas";
import { useDraggableShapes, type DraggableShape } from "./useDraggableShapes";
import {
  drawCheckerboard,
  drawAngleArcs,
  drawSideTicks,
  drawSubscriptLabel,
} from "./canvasUtils";

const CANVAS_W = 640;
const CANVAS_H = 360;
const BASE = 130;
const SNAP_TH = 40;
const AC = ["#f87171", "#60a5fa", "#4ade80"] as const;
const SC = ["rgba(255,255,255,0.9)", "rgba(255,165,60,0.9)"] as const;

interface TriShape extends DraggableShape {}

function toRad(d: number) {
  return (d * Math.PI) / 180;
}

function getVertices(
  cx: number,
  cy: number,
  a: number,
  b: number,
  scale: number
): [number, number][] {
  const c = 180 - a - b;
  const sinA = Math.sin(toRad(a));
  const bc = BASE * scale;
  const ab = (bc / sinA) * Math.sin(toRad(c));
  const bx = -bc / 2, by = 0;
  const cx2 = bc / 2, cy2 = 0;
  const ax = bx + ab * Math.cos(toRad(b));
  const ay = by - ab * Math.sin(toRad(b));
  const centX = (ax + bx + cx2) / 3;
  const centY = (ay + by + cy2) / 3;
  return [
    [ax - centX + cx, ay - centY + cy],
    [bx - centX + cx, by - centY + cy],
    [cx2 - centX + cx, cy2 - centY + cy],
  ];
}

function computeSides(a: number, b: number, scale: number) {
  const c = 180 - a - b;
  const sinA = Math.sin(toRad(a));
  const bc = BASE * scale;
  return {
    bc,
    ab: (bc / sinA) * Math.sin(toRad(c)),
    ac: (bc / sinA) * Math.sin(toRad(b)),
  };
}

function scaleFromBC(v: number) {
  return v / BASE;
}
function scaleFromAB(v: number, a: number, c: number) {
  return (v * Math.sin(toRad(a))) / (BASE * Math.sin(toRad(c)));
}
function scaleFromAC(v: number, a: number, b: number) {
  return (v * Math.sin(toRad(a))) / (BASE * Math.sin(toRad(b)));
}

function drawTri(
  ctx: CanvasRenderingContext2D,
  verts: [number, number][],
  stroke: string,
  sub: string
) {
  ctx.beginPath();
  ctx.moveTo(verts[0][0], verts[0][1]);
  verts.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fillStyle = "rgba(255,200,120,0.07)";
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.lineJoin = "round";
  ctx.stroke();

  verts.forEach((v, i) => {
    const prev = verts[(i + verts.length - 1) % verts.length];
    const next = verts[(i + 1) % verts.length];
    drawAngleArcs(ctx, v, prev, next, 16, i + 1, AC[i]);
  });

  (
    [
      [1, 2, 1, AC[0]],
      [0, 2, 2, AC[1]],
      [0, 1, 3, AC[2]],
    ] as [number, number, number, string][]
  ).forEach(([i1, i2, cnt, col]) => {
    drawSideTicks(ctx, verts[i1], verts[i2], cnt, col);
  });

  const offsets: [number, number][] = [[-6, -14], [-20, 18], [8, 18]];
  verts.forEach((v, i) => {
    drawSubscriptLabel(
      ctx,
      ["A", "B", "C"][i],
      sub,
      v[0] + offsets[i][0],
      v[1] + offsets[i][1],
      AC[i]
    );
  });

  const centX = verts.reduce((s, v) => s + v[0], 0) / 3;
  const centY = verts.reduce((s, v) => s + v[1], 0) / 3;
  ctx.font = "11px sans-serif";
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.textAlign = "center";
  ctx.fillText(`△ ${sub}`, centX, centY + 5);
  ctx.textAlign = "left";
}

function drawSnapGlow(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.shadowBlur = 24;
  ctx.shadowColor = "rgba(255,190,50,0.9)";
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, 2 * Math.PI);
  ctx.strokeStyle = "rgba(255,190,50,0.8)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function SliderItem({
  label,
  value,
  min,
  max,
  onChange,
  color,
  unit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  color: string;
  unit: string;
}) {
  return (
    <label className="flex flex-col items-center gap-0.5 cursor-pointer select-none">
      <span className="text-[10px] font-mono" style={{ color }}>
        {label}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20"
        style={{ accentColor: color }}
      />
      <span className="text-[10px] font-mono text-[#888]">
        {value}
        {unit}
      </span>
    </label>
  );
}

function LockBtn({
  locked,
  onClick,
  label,
}: {
  locked: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      title={locked ? `Unlink ${label}` : `Link ${label}`}
      className={`flex flex-col items-center gap-1 transition-colors ${
        locked ? "text-yellow-400" : "text-[#444] hover:text-[#777]"
      }`}
    >
      <span
        className={`block w-2.5 h-2.5 rounded-full border-2 mx-auto ${
          locked
            ? "bg-yellow-400 border-yellow-400"
            : "border-[#555] bg-transparent"
        }`}
      />
      <span className="text-[9px] font-mono leading-none">{label}</span>
    </button>
  );
}

const INITIAL_SHAPES: TriShape[] = [
  { id: "t1", cx: 175, cy: 180 },
  { id: "t2", cx: 470, cy: 180 },
];

// Clamp angle so triangle stays valid (each angle 5–170°, sum < 180°)
function clampB(b: number, a: number) {
  return Math.max(5, Math.min(b, 173 - a));
}
function derivedB2ForC(a2: number, c1: number) {
  return Math.max(5, Math.min(160, 180 - a2 - c1));
}

export default function UnifiedTriangleViz() {
  const [a1, setA1] = useState(50);
  const [b1, setB1] = useState(70);
  const [scale1, setScale1] = useState(1.0);
  const [a2, setA2] = useState(65);
  const [b2, setB2] = useState(55);
  const [scale2, setScale2] = useState(1.4);

  // Per-pair angle locks
  const [lockA, setLockA] = useState(false);
  const [lockB, setLockB] = useState(false);
  const [lockC, setLockC] = useState(false);

  // Single side-ratio lock (all three side columns share it)
  const [lockedRatio, setLockedRatio] = useState<number | null>(null);

  const c1 = 180 - a1 - b1;
  const c2 = 180 - a2 - b2;
  const s1 = computeSides(a1, b1, scale1);
  const s2 = computeSides(a2, b2, scale2);

  // ── Angle handlers ─────────────────────────────────────────────────────────

  function handleA1(v: number) {
    const na1 = v;
    const nb1 = clampB(b1, na1);
    const nc1 = 180 - na1 - nb1;
    let na2 = a2, nb2 = b2;
    if (lockA) { na2 = na1; nb2 = clampB(nb2, na2); }
    if (lockC) { nb2 = derivedB2ForC(na2, nc1); }
    setA1(na1); setB1(nb1); setA2(na2); setB2(nb2);
  }

  function handleB1(v: number) {
    const nb1 = clampB(v, a1);
    const nc1 = 180 - a1 - nb1;
    let nb2 = b2;
    if (lockB) { nb2 = clampB(nb1, a2); }
    if (lockC) { nb2 = derivedB2ForC(a2, nc1); }
    setB1(nb1); setB2(nb2);
  }

  function handleA2(v: number) {
    const na2 = v;
    const nb2 = clampB(b2, na2);
    const nc2 = 180 - na2 - nb2;
    let na1 = a1, nb1 = b1;
    if (lockA) { na1 = na2; nb1 = clampB(nb1, na1); }
    if (lockC) { nb1 = derivedB2ForC(na1, nc2); } // keep C1=C2 by adjusting b1
    setA2(na2); setB2(nb2); setA1(na1); setB1(nb1);
  }

  function handleB2(v: number) {
    const nb2 = clampB(v, a2);
    const nc2 = 180 - a2 - nb2;
    let nb1 = b1;
    if (lockB) { nb1 = clampB(nb2, a1); }
    if (lockC) { nb1 = derivedB2ForC(a1, nc2); } // keep C1=C2 by adjusting b1
    setB2(nb2); setB1(nb1);
  }

  // C sliders adjust B (since C = 180 - A - B)
  function handleC1(v: number) {
    const nb1 = Math.max(5, Math.min(160, 180 - a1 - v));
    const nc1 = 180 - a1 - nb1;
    let nb2 = b2;
    if (lockB) { nb2 = clampB(nb1, a2); }
    if (lockC) { nb2 = derivedB2ForC(a2, nc1); }
    setB1(nb1); setB2(nb2);
  }

  function handleC2(v: number) {
    const nb2 = Math.max(5, Math.min(160, 180 - a2 - v));
    const nc2 = 180 - a2 - nb2;
    let nb1 = b1;
    if (lockB) { nb1 = clampB(nb2, a1); }
    if (lockC) { nb1 = derivedB2ForC(a1, nc2); }
    setB2(nb2); setB1(nb1);
  }

  // ── Scale handlers ─────────────────────────────────────────────────────────

  function handleScale1(v: number) {
    const s = Math.max(0.1, v);
    setScale1(s);
    if (lockedRatio !== null) setScale2(s * lockedRatio);
  }

  function handleScale2(v: number) {
    const s = Math.max(0.1, v);
    setScale2(s);
    if (lockedRatio !== null) setScale1(s / lockedRatio);
  }

  // ── Lock toggles ───────────────────────────────────────────────────────────

  function toggleLockA() {
    if (!lockA) setA2(a1);
    setLockA((la) => !la);
  }
  function toggleLockB() {
    if (!lockB) setB2(b1);
    setLockB((lb) => !lb);
  }
  function toggleLockC() {
    if (!lockC) setB2(derivedB2ForC(a2, c1)); // snap C2 to C1
    setLockC((lc) => !lc);
  }
  function toggleScaleLock() {
    setLockedRatio((r) => (r === null ? scale2 / scale1 : null));
  }

  // ── Similarity detection (from actual values, not lock state) ──────────────

  const EPS_DEG = 0.6;
  const EPS_RATIO = 0.03;
  const aMatch = Math.abs(a1 - a2) < EPS_DEG;
  const bMatch = Math.abs(b1 - b2) < EPS_DEG;
  const cMatch = Math.abs(c1 - c2) < EPS_DEG;
  const aaMatch = [aMatch, bMatch, cMatch].filter(Boolean).length >= 2;

  const rAB = s1.ab / s2.ab;
  const rBC = s1.bc / s2.bc;
  const rAC = s1.ac / s2.ac;
  const allProp =
    Math.abs(rAB - rBC) < EPS_RATIO && Math.abs(rBC - rAC) < EPS_RATIO;
  const sasAtA = aMatch && Math.abs(rAB - rAC) < EPS_RATIO;
  const sasAtB = bMatch && Math.abs(rAB - rBC) < EPS_RATIO;
  const sasAtC = cMatch && Math.abs(rAC - rBC) < EPS_RATIO;

  const similarType = aaMatch
    ? "AA — Similar"
    : allProp
    ? "SSS — Similar"
    : sasAtA || sasAtB || sasAtC
    ? "SAS — Similar"
    : null;

  // ── Canvas ─────────────────────────────────────────────────────────────────

  const { shapes, canvasHandlers, isDragging, isSnapped, pan } =
    useDraggableShapes<TriShape>(
      INITIAL_SHAPES,
      (s) =>
        s.id === "t1"
          ? getVertices(s.cx, s.cy, a1, b1, scale1)
          : getVertices(s.cx, s.cy, a2, b2, scale2),
      { snapThreshold: SNAP_TH }
    );

  const onDraw = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      drawCheckerboard(ctx, CANVAS_W, CANVAS_H);
      ctx.save();
      ctx.translate(pan.x, pan.y);
      if (isSnapped) drawSnapGlow(ctx, shapes[0].cx, shapes[0].cy);
      const params: [number, number, number][] = [
        [a1, b1, scale1],
        [a2, b2, scale2],
      ];
      shapes.forEach((s, i) => {
        const [a, b, sc] = params[i];
        drawTri(ctx, getVertices(s.cx, s.cy, a, b, sc), SC[i], String(i + 1));
      });
      ctx.restore();
    },
    [shapes, a1, b1, scale1, a2, b2, scale2, isSnapped, pan]
  );

  const statusBar = similarType ? (
    <>
      <span className="text-yellow-400 font-semibold">{similarType}</span>
      <span className="text-[#444] mx-1">|</span>
      <span className="text-[#888]">white = △ 1, orange = △ 2</span>
    </>
  ) : (
    <span className="text-[#666]">
      adjust angles or sides freely — lock pairs to explore similarity
    </span>
  );

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <MathCanvas
        width={CANVAS_W}
        height={CANVAS_H}
        onDraw={onDraw}
        canvasHandlers={canvasHandlers}
        isDragging={isDragging}
        statusBar={statusBar}
        className="flex-1"
      />

      <div className="border-t border-[#2d2d2d] px-6 py-3 bg-[#161616] flex justify-center">
        <div
          className="grid items-center"
          style={{
            gridTemplateColumns: "auto auto auto 1px auto auto auto",
            columnGap: 10,
            rowGap: 6,
          }}
        >
          {/* ── Row 1: Triangle 1 ── */}
          <SliderItem
            label="∠A₁"
            value={a1}
            min={10}
            max={Math.min(160, 173 - b1)}
            onChange={handleA1}
            color={AC[0]}
            unit="°"
          />
          <SliderItem
            label="∠B₁"
            value={b1}
            min={5}
            max={Math.min(160, 173 - a1)}
            onChange={handleB1}
            color={AC[1]}
            unit="°"
          />
          <SliderItem
            label="∠C₁"
            value={c1}
            min={5}
            max={Math.min(160, 175 - a1)}
            onChange={handleC1}
            color={AC[2]}
            unit="°"
          />
          <div className="self-stretch bg-[#2d2d2d]" />
          <SliderItem
            label="A₁B₁"
            value={Math.round(s1.ab)}
            min={20}
            max={500}
            onChange={(v) => handleScale1(scaleFromAB(v, a1, c1))}
            color={AC[2]}
            unit="px"
          />
          <SliderItem
            label="B₁C₁"
            value={Math.round(s1.bc)}
            min={20}
            max={500}
            onChange={(v) => handleScale1(scaleFromBC(v))}
            color={AC[0]}
            unit="px"
          />
          <SliderItem
            label="A₁C₁"
            value={Math.round(s1.ac)}
            min={20}
            max={500}
            onChange={(v) => handleScale1(scaleFromAC(v, a1, b1))}
            color={AC[1]}
            unit="px"
          />

          {/* ── Row 2: Lock buttons (one per column) ── */}
          <LockBtn locked={lockA} onClick={toggleLockA} label="∠A" />
          <LockBtn locked={lockB} onClick={toggleLockB} label="∠B" />
          <LockBtn locked={lockC} onClick={toggleLockC} label="∠C" />
          <div />
          <LockBtn locked={lockedRatio !== null} onClick={toggleScaleLock} label="AB" />
          <LockBtn locked={lockedRatio !== null} onClick={toggleScaleLock} label="BC" />
          <LockBtn locked={lockedRatio !== null} onClick={toggleScaleLock} label="AC" />

          {/* ── Row 3: Triangle 2 ── */}
          <SliderItem
            label="∠A₂"
            value={a2}
            min={10}
            max={Math.min(160, 173 - b2)}
            onChange={handleA2}
            color={AC[0]}
            unit="°"
          />
          <SliderItem
            label="∠B₂"
            value={b2}
            min={5}
            max={Math.min(160, 173 - a2)}
            onChange={handleB2}
            color={AC[1]}
            unit="°"
          />
          <SliderItem
            label="∠C₂"
            value={c2}
            min={5}
            max={Math.min(160, 175 - a2)}
            onChange={handleC2}
            color={AC[2]}
            unit="°"
          />
          <div className="self-stretch bg-[#2d2d2d]" />
          <SliderItem
            label="A₂B₂"
            value={Math.round(s2.ab)}
            min={20}
            max={500}
            onChange={(v) => handleScale2(scaleFromAB(v, a2, c2))}
            color={AC[2]}
            unit="px"
          />
          <SliderItem
            label="B₂C₂"
            value={Math.round(s2.bc)}
            min={20}
            max={500}
            onChange={(v) => handleScale2(scaleFromBC(v))}
            color={AC[0]}
            unit="px"
          />
          <SliderItem
            label="A₂C₂"
            value={Math.round(s2.ac)}
            min={20}
            max={500}
            onChange={(v) => handleScale2(scaleFromAC(v, a2, b2))}
            color={AC[1]}
            unit="px"
          />
        </div>
      </div>
    </div>
  );
}
