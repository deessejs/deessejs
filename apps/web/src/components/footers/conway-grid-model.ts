export { CELL_SIZE, ROWS, TICK_MS, INJECTION_RETRY_TICKS, FIRST_INJECTION_TICKS_MIN, FIRST_INJECTION_TICKS_MAX, NEXT_INJECTION_TICKS_MIN, NEXT_INJECTION_TICKS_MAX } from "./conway-grid-config.js"
export * from "./conway-grid-core.js"
export * from "./conway-grid-drawing.js"
export * from "./conway-grid-grid-utils.js"
export * from "./conway-grid-patterns.js"
export * from "./conway-grid-simulation.js"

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
