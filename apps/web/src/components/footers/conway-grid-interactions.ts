import * as React from "react"
import { drawLine, pointerToCell, type SimAction } from "@/components/footers/conway-grid-model"

export const handlePointerDown = (
  e: React.PointerEvent<SVGSVGElement>,
  cols: number,
  rows: number,
  isDrawingRef: React.MutableRefObject<boolean>,
  lastCellRef: React.MutableRefObject<[number, number] | null>,
  pointerIdRef: React.MutableRefObject<number | null>,
  svgRef: React.RefObject<SVGSVGElement | null>,
  dispatch: React.Dispatch<SimAction>
) => {
  if (pointerIdRef.current !== null) return
  // Reject non-primary buttons on mouse pointers. PointerType "mouse"
  // exposes e.button; touch / pen always have button === 0.
  if (e.pointerType === "mouse" && e.button !== 0) return
  const rect = e.currentTarget.getBoundingClientRect()
  const cell = pointerToCell(e.clientX, e.clientY, rect, cols, rows)
  if (!cell) return
  e.preventDefault()
  try {
    e.currentTarget.setPointerCapture(e.pointerId)
  } catch {
    // Some browsers throw if the pointer has already been released.
  }
  pointerIdRef.current = e.pointerId
  isDrawingRef.current = true
  const tuple: [number, number] = [cell.col, cell.row]
  lastCellRef.current = tuple
  dispatch({ type: "DRAW", cells: [tuple] })
}

export const handlePointerMove = (
  e: React.PointerEvent<SVGSVGElement>,
  cols: number,
  rows: number,
  isDrawingRef: React.MutableRefObject<boolean>,
  lastCellRef: React.MutableRefObject<[number, number] | null>,
  pointerIdRef: React.MutableRefObject<number | null>,
  dispatch: React.Dispatch<SimAction>
) => {
  if (!isDrawingRef.current) return
  if (pointerIdRef.current !== e.pointerId) return
  const rect = e.currentTarget.getBoundingClientRect()
  const cell = pointerToCell(e.clientX, e.clientY, rect, cols, rows)
  if (!cell) {
    // Out of bounds: clear the last cell so a re-entry doesn't
    // draw a line back to the previous interior position.
    lastCellRef.current = null
    return
  }
  const next: [number, number] = [cell.col, cell.row]
  const last = lastCellRef.current
  if (last) {
    if (last[0] === next[0] && last[1] === next[1]) {
      // Same cell: dispatch anyway so a cell killed by Conway
      // between two pointermoves can be revived.
      dispatch({ type: "DRAW", cells: [next] })
      lastCellRef.current = next
      return
    }
    dispatch({
      type: "DRAW",
      cells: drawLine(last[0], last[1], next[0], next[1]),
    })
  } else {
    dispatch({ type: "DRAW", cells: [next] })
  }
  lastCellRef.current = next
}

export const handlePointerEnd = (
  e: React.PointerEvent<SVGSVGElement>,
  isDrawingRef: React.MutableRefObject<boolean>,
  lastCellRef: React.MutableRefObject<[number, number] | null>,
  pointerIdRef: React.MutableRefObject<number | null>,
  svgRef: React.RefObject<SVGSVGElement | null>
) => {
  if (pointerIdRef.current !== e.pointerId) return
  const svg = svgRef.current
  if (svg && svg.hasPointerCapture(e.pointerId)) {
    try {
      svg.releasePointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }
  pointerIdRef.current = null
  isDrawingRef.current = false
  lastCellRef.current = null
}

// ----------------------------------------------------------------------
// Keyboard handler: focusable cursor + Space / Enter to draw. The
// cursor is initialised at the centre of the grid the first time the
// wrapper takes focus or an arrow key is pressed.
// ----------------------------------------------------------------------

export const handleKeyDown = (
  e: React.KeyboardEvent<HTMLDivElement>,
  cols: number,
  rows: number,
  cursor: [number, number] | null,
  setCursor: React.Dispatch<React.SetStateAction<[number, number] | null>>,
  dispatch: React.Dispatch<SimAction>
) => {
  if (cols < 3 || rows < 1) return
  const isArrow =
    e.key === "ArrowUp" ||
    e.key === "ArrowDown" ||
    e.key === "ArrowLeft" ||
    e.key === "ArrowRight"
  const isActivate = e.key === " " || e.key === "Enter"
  if (!isArrow && !isActivate) return
  e.preventDefault()
  const current: [number, number] = cursor ?? [
    Math.floor(cols / 2),
    Math.floor(rows / 2),
  ]
  if (isActivate) {
    dispatch({ type: "DRAW", cells: [current] })
    setCursor(current)
    return
  }
  let next: [number, number] = current
  if (e.key === "ArrowUp") next = [current[0], Math.max(0, current[1] - 1)]
  else if (e.key === "ArrowDown")
    next = [current[0], Math.min(rows - 1, current[1] + 1)]
  else if (e.key === "ArrowLeft")
    next = [Math.max(0, current[0] - 1), current[1]]
  else if (e.key === "ArrowRight")
    next = [Math.min(cols - 1, current[0] + 1), current[1]]
  setCursor(next)
}
