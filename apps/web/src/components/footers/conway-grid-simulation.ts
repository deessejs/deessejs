import { canPlaceEmpty, injectPattern, type ConwayPattern } from "@/components/footers/conway-grid-patterns"
import { createTopology, gridsEqual, stepWithTopology, type ConwayTopology } from "@/components/footers/conway-grid-core"
import { INJECTION_MARGIN } from "@/components/footers/conway-grid-config"

export type SimState = {
  cols: number
  rows: number
  grid: Uint8Array
  mode: "active" | "stable"
  topology: ConwayTopology
}

export type SimAction =
  | { type: "STEP" }
  | { type: "INJECT"; pattern: ConwayPattern; x: number; y: number }
  | { type: "SEED"; grid: Uint8Array; cols: number; rows: number }
  | { type: "DRAW"; cells: ReadonlyArray<readonly [number, number]> }

export function simReducer(state: SimState, action: SimAction): SimState {
  switch (action.type) {
    case "SEED":
      return seedSimulation(action)
    case "STEP":
      return stepSimulation(state)
    case "INJECT":
      return injectSimulation(state, action)
    case "DRAW":
      return drawSimulation(state, action.cells)
  }
}

function seedSimulation(
  action: Extract<SimAction, { type: "SEED" }>
): SimState {
  return {
    cols: action.cols,
    rows: action.rows,
    grid: action.grid,
    mode: "active",
    topology: createTopology(action.cols, action.rows),
  }
}

function stepSimulation(state: SimState): SimState {
  if (state.mode !== "active" || state.cols < 3 || state.rows < 3) return state
  const result = stepWithTopology(state.grid, state.topology)
  if (!result.changed) return { ...state, mode: "stable" }
  return { ...state, grid: result.grid }
}

function injectSimulation(
  state: SimState,
  action: Extract<SimAction, { type: "INJECT" }>
): SimState {
  // Recheck the empty margins because the grid may have changed since the
  // picker returned this placement.
  if (
    !canPlaceEmpty(
      state.grid,
      state.cols,
      state.rows,
      action.x,
      action.y,
      action.pattern,
      INJECTION_MARGIN
    )
  ) {
    return state
  }
  const next = injectPattern(
    state.grid,
    state.cols,
    state.rows,
    action.x,
    action.y,
    action.pattern
  )
  if (gridsEqual(state.grid, next)) return state
  return { ...state, grid: next, mode: "active" }
}

function drawSimulation(
  state: SimState,
  cells: ReadonlyArray<readonly [number, number]>
): SimState {
  // Copy lazily so drawing an already-live cell stays idempotent.
  let next: Uint8Array | null = null
  for (const [col, row] of cells) {
    if (!Number.isInteger(col) || !Number.isInteger(row)) continue
    if (col < 0 || col >= state.cols || row < 0 || row >= state.rows) continue
    const index = row * state.cols + col
    if (state.grid[index] === 1) continue
    if (next === null) next = new Uint8Array(state.grid)
    next[index] = 1
  }
  if (next === null) return state
  return { ...state, grid: next, mode: "active" }
}

export const INITIAL_SIM: SimState = {
  cols: 0,
  rows: 0,
  grid: new Uint8Array(0),
  mode: "active",
  topology: createTopology(0, 0),
}
