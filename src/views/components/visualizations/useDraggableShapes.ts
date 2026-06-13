import { useState, useCallback, useRef } from "react";
import type React from "react";
import { pointInPolygon } from "./canvasUtils";

export interface DraggableShape {
  id: string;
  cx: number;
  cy: number;
}

type DragState =
  | { kind: "shape"; id: string; offsetX: number; offsetY: number }
  | { kind: "pan"; startMouseX: number; startMouseY: number; startPanX: number; startPanY: number };

function getRawCanvasPos(e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  const scaleX = e.currentTarget.width / rect.width;
  const scaleY = e.currentTarget.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

interface UseDraggableShapesOptions<T> {
  snapThreshold?: number;
  getSnapPoint?: (shape: T) => [number, number];
}

export function useDraggableShapes<T extends DraggableShape>(
  initialShapes: T[],
  getPolygon: (shape: T) => [number, number][],
  options?: UseDraggableShapesOptions<T>
): {
  shapes: T[];
  updateShape: (id: string, patch: Partial<T>) => void;
  canvasHandlers: {
    onMouseDown: React.MouseEventHandler<HTMLCanvasElement>;
    onMouseMove: React.MouseEventHandler<HTMLCanvasElement>;
    onMouseUp: React.MouseEventHandler<HTMLCanvasElement>;
    onMouseLeave: React.MouseEventHandler<HTMLCanvasElement>;
  };
  isDragging: boolean;
  isSnapped: boolean;
  pan: { x: number; y: number };
} {
  const [shapes, setShapes] = useState<T[]>(initialShapes);
  const dragRef = useRef<DragState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const panRef = useRef({ x: 0, y: 0 });

  const getPolygonRef = useRef(getPolygon);
  getPolygonRef.current = getPolygon;

  const snapThresholdRef = useRef(options?.snapThreshold ?? 0);
  snapThresholdRef.current = options?.snapThreshold ?? 0;

  const getSnapPointRef = useRef(options?.getSnapPoint);
  getSnapPointRef.current = options?.getSnapPoint;

  const updateShape = useCallback((id: string, patch: Partial<T>) => {
    setShapes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const raw = getRawCanvasPos(e);
    const wx = raw.x - panRef.current.x;
    const wy = raw.y - panRef.current.y;

    setShapes((prev) => {
      const hit = [...prev].reverse().find((s) => pointInPolygon(wx, wy, getPolygonRef.current(s)));
      if (hit) {
        dragRef.current = { kind: "shape", id: hit.id, offsetX: wx - hit.cx, offsetY: wy - hit.cy };
      } else {
        dragRef.current = { kind: "pan", startMouseX: raw.x, startMouseY: raw.y, startPanX: panRef.current.x, startPanY: panRef.current.y };
      }
      setIsDragging(true);
      return prev;
    });
  }, []);

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const raw = getRawCanvasPos(e);

    if (drag.kind === "pan") {
      const nx = drag.startPanX + (raw.x - drag.startMouseX);
      const ny = drag.startPanY + (raw.y - drag.startMouseY);
      panRef.current = { x: nx, y: ny };
      setPan({ x: nx, y: ny });
      return;
    }

    const { id, offsetX, offsetY } = drag;
    const wx = raw.x - panRef.current.x;
    const wy = raw.y - panRef.current.y;

    setShapes((prev) => {
      let newCx = wx - offsetX;
      let newCy = wy - offsetY;

      const threshold = snapThresholdRef.current;
      if (threshold > 0) {
        const other = prev.find((s) => s.id !== id);
        if (other) {
          const snapFn = getSnapPointRef.current;
          if (snapFn) {
            const dragged = prev.find((s) => s.id === id)!;
            const draggedSnapPt = snapFn({ ...dragged, cx: newCx, cy: newCy });
            const otherSnapPt = snapFn(other);
            const dist = Math.hypot(draggedSnapPt[0] - otherSnapPt[0], draggedSnapPt[1] - otherSnapPt[1]);
            if (dist < threshold) {
              newCx = otherSnapPt[0] - (draggedSnapPt[0] - newCx);
              newCy = otherSnapPt[1] - (draggedSnapPt[1] - newCy);
            }
          } else {
            const dist = Math.hypot(newCx - other.cx, newCy - other.cy);
            if (dist < threshold) {
              newCx = other.cx;
              newCy = other.cy;
            }
          }
        }
      }

      return prev.map((s) => (s.id === id ? { ...s, cx: newCx, cy: newCy } : s));
    });
  }, []);

  const onMouseUp = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const onMouseLeave = useCallback(() => {
    dragRef.current = null;
    setIsDragging(false);
  }, []);

  const threshold = options?.snapThreshold ?? 0;
  const snapFn = options?.getSnapPoint;
  const isSnapped = (() => {
    if (!threshold || shapes.length < 2) return false;
    const p0 = snapFn ? snapFn(shapes[0]) : [shapes[0].cx, shapes[0].cy];
    const p1 = snapFn ? snapFn(shapes[1]) : [shapes[1].cx, shapes[1].cy];
    return Math.hypot(p0[0] - p1[0], p0[1] - p1[1]) < threshold;
  })();

  return {
    shapes,
    updateShape,
    canvasHandlers: { onMouseDown, onMouseMove, onMouseUp, onMouseLeave },
    isDragging,
    isSnapped,
    pan,
  };
}
