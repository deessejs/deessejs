"use client"

import * as React from "react"
import {
  useCallback,
  useReducer,
  useRef,
  useState,
  useMemo,
} from "react"
import { useReducedMotion } from "motion/react"
import { useConwayGridEffects } from "@/hooks/footers/use-conway-grid-effects"
import { cn } from "@workspace/ui/lib/utils"
import {
  CELL_SIZE, ROWS, TICK_MS, INJECTION_RETRY_TICKS,
  FIRST_INJECTION_TICKS_MIN, FIRST_INJECTION_TICKS_MAX,
  NEXT_INJECTION_TICKS_MIN, NEXT_INJECTION_TICKS_MAX,
  type SimState, simReducer, INITIAL_SIM, seedGrid, randomInRange, pickInjection,
} from "@/components/footers/conway-grid-model"
export * from "@/components/footers/conway-grid-model"
import { LiveCells } from "@/components/footers/conway-grid-live-cells"
import { handleKeyDown, handlePointerDown, handlePointerEnd, handlePointerMove } from "@/components/footers/conway-grid-interactions"

export function ConwayGrid({ className }: { className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()

  const [sim, dispatch] = useReducer(simReducer, INITIAL_SIM)
  const cols = sim.cols
  const rows = sim.rows
  const grid = sim.grid

  const [isInView, setIsInView] = useState(true)
  const [docVisible, setDocVisible] = useState<boolean>(
    typeof document === "undefined"
      ? true
      : document.visibilityState === "visible"
  )

  // Refs that mirror the reducer's state and the injection countdown so
  // the timer effect does not have to re-install on every generation or
  // every countdown decrement. The interval is set up once per
  // dependency change of `cols`, `isInView`, `docVisible`, and
  // `reduceMotion` — none of which flips on each tick.
  const gridRef = useRef<Uint8Array>(sim.grid)
  const modeRef = useRef<SimState["mode"]>(sim.mode)
  const countdownRef = useRef<number>(0)

  // Per-column opacity pre-computed when the column count changes. The
  // radial gradient is a function of column index only; computing it
  // once per (cols) change avoids recomputing the same alpha for every
  // live cell on every generation.
  const columnOpacity = useMemo<Float64Array>(() => {
    const out = new Float64Array(cols)
    if (cols === 0) return out
    const centerCol = (cols - 1) / 2
    const maxDistance = Math.max(centerCol, 1)
    for (let c = 0; c < cols; c++) {
      const distance = Math.abs(c - centerCol) / maxDistance
      out[c] = 0.05 + (1 - distance * distance) * 0.95
    }
    return out
  }, [cols])

  // Keep `gridRef` and `modeRef` in sync with the reducer output.
  // This is a one-way mirror; we never read the ref to drive a render.
  // Pointer capture lasts through the gesture. Leaving the grid clears
  // `lastCellRef`, so re-entry does not draw a line from the prior cell.
  const svgRef = useRef<SVGSVGElement>(null)
  const isDrawingRef = useRef(false)
  const lastCellRef = useRef<[number, number] | null>(null)
  const pointerIdRef = useRef<number | null>(null)

  // Keyboard cursor state. Initialised to null; set on focus or on the
  // first arrow-key press.
  const [cursor, setCursor] = useState<[number, number] | null>(null)

  /**
   * End the active gesture cleanly. Releases the pointer capture if
   * it's still held, then resets the gesture state. Called on
   * pointerup / pointercancel / lostpointercapture, and on resize
   * before the grid is replaced.
   */
  const endGesture = useCallback(() => {
    const id = pointerIdRef.current
    if (id !== null) {
      const svg = svgRef.current
      if (svg && svg.hasPointerCapture(id)) {
        try {
          svg.releasePointerCapture(id)
        } catch {
          // The pointer may already be released. Swallow.
        }
      }
    }
    pointerIdRef.current = null
    isDrawingRef.current = false
    lastCellRef.current = null
  }, [])

  useConwayGridEffects({
    wrapperRef, sim, cols, rows, isInView, docVisible, reduceMotion: Boolean(reduceMotion), dispatch,
    setIsInView, setDocVisible, setCursor, gridRef, modeRef, countdownRef, endGesture,
    cellSize: CELL_SIZE, rowsCount: ROWS, tickMs: TICK_MS,
    firstInjectionMin: FIRST_INJECTION_TICKS_MIN, firstInjectionMax: FIRST_INJECTION_TICKS_MAX,
    nextInjectionMin: NEXT_INJECTION_TICKS_MIN, nextInjectionMax: NEXT_INJECTION_TICKS_MAX,
    retryTicks: INJECTION_RETRY_TICKS, seedGrid, randomInRange, pickInjection,
  })

  // When the wrapper takes focus, initialise the keyboard cursor at
  // the centre of the grid (if the grid is wide enough).
  const handleFocus = () => {
    if (cols >= 3 && rows >= 1 && cursor === null) {
      setCursor([Math.floor(cols / 2), Math.floor(rows / 2)])
    }
  }

  return (
    <div
      ref={wrapperRef}
      role="application"
      aria-label="Conway grid. Click or drag to add live cells. Use arrow keys to move the cursor and Space to add a cell at the cursor."
      tabIndex={0}
      onFocus={handleFocus}
      onKeyDown={(e) =>
        handleKeyDown(e, cols, rows, cursor, setCursor, dispatch)
      }
      className={cn(
        "relative h-60 touch-none overflow-hidden focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      {cols > 0 && grid.length === cols * rows && (
        <svg
          ref={svgRef}
          width={cols * CELL_SIZE}
          height={rows * CELL_SIZE}
          viewBox={`0 0 ${cols * CELL_SIZE} ${rows * CELL_SIZE}`}
          aria-hidden="true"
          className="block cursor-crosshair text-foreground"
          onPointerDown={(e) =>
            handlePointerDown(
              e,
              cols,
              rows,
              isDrawingRef,
              lastCellRef,
              pointerIdRef,
              svgRef,
              dispatch
            )
          }
          onPointerMove={(e) =>
            handlePointerMove(
              e,
              cols,
              rows,
              isDrawingRef,
              lastCellRef,
              pointerIdRef,
              dispatch
            )
          }
          onPointerUp={(e) =>
            handlePointerEnd(e, isDrawingRef, lastCellRef, pointerIdRef, svgRef)
          }
          onPointerCancel={(e) =>
            handlePointerEnd(e, isDrawingRef, lastCellRef, pointerIdRef, svgRef)
          }
          onLostPointerCapture={(e) =>
            handlePointerEnd(e, isDrawingRef, lastCellRef, pointerIdRef, svgRef)
          }
        >
          <LiveCells
            grid={grid}
            cols={cols}
            rows={rows}
            columnOpacity={columnOpacity}
          />
          {cursor && (
            <rect
              x={cursor[0] * CELL_SIZE}
              y={cursor[1] * CELL_SIZE}
              width={CELL_SIZE}
              height={CELL_SIZE}
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeDasharray="2 2"
              pointerEvents="none"
              data-testid="conway-cursor"
            />
          )}
        </svg>
      )}
    </div>
  )
}
export { ConwayBand } from "@/components/footers/conway-band"
