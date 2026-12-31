import { useCallback, useEffect, useRef, useState } from "react";
import type React from "react";

export interface Position {
  x: number;
  y: number;
}

interface UseDraggablePositionOptions {
  storageKey: string;
  margin?: number;
  dragThreshold?: number;
  holdDelayMs?: number;
}

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  originLeft: number;
  originTop: number;
  width: number;
  height: number;
}

const DEFAULT_WIDTH = 48;
const DEFAULT_HEIGHT = 48;

function clampPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  margin: number,
): Position {
  const maxX = Math.max(margin, window.innerWidth - width - margin);
  const maxY = Math.max(margin, window.innerHeight - height - margin);
  return {
    x: Math.min(Math.max(margin, x), maxX),
    y: Math.min(Math.max(margin, y), maxY),
  };
}

/**
 * Enables click-and-hold / pointer dragging for a fixed-position element,
 * clamping it within the viewport and persisting its position in localStorage.
 */
export function useDraggablePosition({
  storageKey,
  margin = 12,
  dragThreshold = 5,
  holdDelayMs = 200,
}: UseDraggablePositionOptions) {
  const elementRef = useRef<HTMLButtonElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasDraggedRef = useRef(false);
  const latestPosRef = useRef<Position | null>(null);

  const [position, setPosition] = useState<Position | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const updatePosition = useCallback((next: Position | null) => {
    latestPosRef.current = next;
    setPosition(next);
  }, []);

  // Hydrate saved position from localStorage after mount (SSR-safe).
  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw) as Partial<Position>;
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          const rect = elementRef.current?.getBoundingClientRect();
          const width = rect?.width || DEFAULT_WIDTH;
          const height = rect?.height || DEFAULT_HEIGHT;
          updatePosition(clampPosition(parsed.x, parsed.y, width, height, margin));
        }
      } catch {
        // Ignore malformed storage values.
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [storageKey, margin, updatePosition]);

  // Re-clamp position when the viewport resizes.
  useEffect(() => {
    const handleResize = () => {
      const current = latestPosRef.current;
      if (!current) return;
      const rect = elementRef.current?.getBoundingClientRect();
      const width = rect?.width || DEFAULT_WIDTH;
      const height = rect?.height || DEFAULT_HEIGHT;
      const clamped = clampPosition(current.x, current.y, width, height, margin);
      updatePosition(clamped);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(clamped));
      } catch {
        // Ignore storage errors.
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [margin, storageKey, updatePosition]);

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
    };
  }, []);

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.setPointerCapture(e.pointerId);

    hasDraggedRef.current = false;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      width: rect.width,
      height: rect.height,
    };

    clearHoldTimer();
    holdTimerRef.current = setTimeout(() => {
      if (dragRef.current) {
        setIsDragging(true);
      }
    }, holdDelayMs);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!hasDraggedRef.current) {
      if (Math.hypot(dx, dy) <= dragThreshold) return;
      hasDraggedRef.current = true;
      clearHoldTimer();
      setIsDragging(true);
    }

    const next = clampPosition(
      drag.originLeft + dx,
      drag.originTop + dy,
      drag.width,
      drag.height,
      margin,
    );
    updatePosition(next);
  };

  const finishDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    clearHoldTimer();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    dragRef.current = null;
    setIsDragging(false);

    if (hasDraggedRef.current && latestPosRef.current) {
      try {
        window.localStorage.setItem(
          storageKey,
          JSON.stringify(latestPosRef.current),
        );
      } catch {
        // Ignore storage errors.
      }
    }
  };

  const consumeDragClick = () => {
    if (hasDraggedRef.current) {
      hasDraggedRef.current = false;
      return true;
    }
    return false;
  };

  const syncPosition = useCallback(
    (next: Position) => {
      const clamped = clampPosition(
        next.x,
        next.y,
        DEFAULT_WIDTH,
        DEFAULT_HEIGHT,
        margin,
      );
      updatePosition(clamped);
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(clamped));
      } catch {
        // Ignore storage errors.
      }
    },
    [margin, storageKey, updatePosition],
  );

  return {
    elementRef,
    position,
    isDragging,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: finishDrag,
      onPointerCancel: finishDrag,
    },
    consumeDragClick,
    syncPosition,
  };
}
