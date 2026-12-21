export { CELL_SIZE, ROWS, TICK_MS, INJECTION_RETRY_TICKS, FIRST_INJECTION_TICKS_MIN, FIRST_INJECTION_TICKS_MAX, NEXT_INJECTION_TICKS_MIN, NEXT_INJECTION_TICKS_MAX } from "@/components/footers/conway-grid-config"
export * from "@/components/footers/conway-grid-core"
export * from "@/components/footers/conway-grid-drawing"
export * from "@/components/footers/conway-grid-grid-utils"
export * from "@/components/footers/conway-grid-patterns"
export * from "@/components/footers/conway-grid-simulation"

export function randomInRange(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1))
}

// ----------------------------------------------------------------------
// LiveCells: a memoised SVG layer that draws one <path> per column.
// Each path groups all live cells in that column under a single
// `fillOpacity` (the per-column radial gradient), so the DOM count is
// bounded by the number of columns rather than by the number of live
// cells. React.memo + stable props keep the cursor's keyboard state
// from re-rendering this layer.
// ----------------------------------------------------------------------
