import { countLive, centerIndex } from "@/components/footers/conway-grid-grid-utils"

export function seedGrid(
  cols: number,
  rows: number,
  rng: () => number
): Uint8Array {
  const grid = new Uint8Array(cols * rows)
  const centerCol = cols > 0 ? (cols - 1) / 2 : 0
  const maxDistance = Math.max(centerCol, 1)

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const distance = Math.abs(c - centerCol) / maxDistance
      const probability = 0.05 + (1 - distance ** 2) * 0.45
      grid[r * cols + c] = rng() < probability ? 1 : 0
    }
  }

  if (countLive(grid) === 0 && grid.length > 0) {
    grid[centerIndex(cols, rows)] = 1
  }

  return grid
}

/**
 * Classic Conway B3/S23 on a toroidal grid. A live cell with 2 or 3
 * live neighbours survives; a dead cell with exactly 3 live neighbours
 * becomes alive; everything else dies. The grid wraps on both axes: the
 * left edge is adjacent to the right edge, and the top edge to the
 * bottom edge. `cols` and `rows` must both be >= 3 for the standard
 * 8-neighbour kernel to have distinct coordinates after wrapping; below
 * that, the caller should not invoke the simulation.
 */
export function stepGrid(
  grid: Uint8Array,
  cols: number,
  rows: number
): Uint8Array {
  return stepWithTopology(grid, createTopology(cols, rows)).grid
}

/**
 * Precomputed toroidal topology. The dimensions only change there; the
 * neighbour offsets can be prepared once and reused on every step.
 *
 * `left[c]` and `right[c]` are column indices. `above[r]` and `below[r]`
 * are direct offsets in the row-major grid, so the inner loop avoids a
 * multiplication per neighbour.
 */
export type ConwayTopology = {
  cols: number
  rows: number
  left: Int32Array
  right: Int32Array
  above: Int32Array
  below: Int32Array
}

export function createTopology(cols: number, rows: number): ConwayTopology {
  const left = new Int32Array(cols)
  const right = new Int32Array(cols)
  const above = new Int32Array(rows)
  const below = new Int32Array(rows)

  for (let c = 0; c < cols; c++) {
    left[c] = c === 0 ? cols - 1 : c - 1
    right[c] = c === cols - 1 ? 0 : c + 1
  }

  for (let r = 0; r < rows; r++) {
    above[r] = (r === 0 ? rows - 1 : r - 1) * cols
    below[r] = (r === rows - 1 ? 0 : r + 1) * cols
  }

  return { cols, rows, left, right, above, below }
}

/**
 * Apply one B3/S23 generation using a precomputed topology. Returns
 * the new grid plus a `changed` flag (true if at least one cell
 * flipped). The caller decides what to do with stability; the pure
 * function does not mutate any input.
 *
 * `cols` and `rows` must both be >= 3 for the standard 8-neighbour
 * kernel to have distinct coordinates after wrapping.
 */
export function stepWithTopology(
  grid: Uint8Array,
  topology: ConwayTopology
): { grid: Uint8Array; changed: boolean } {
  const { cols, rows, left, right, above, below } = topology
  const next = new Uint8Array(grid.length)
  let changed = false

  for (let r = 0; r < rows; r++) {
    const row = r * cols
    const up = above[r] ?? 0
    const down = below[r] ?? 0

    for (let c = 0; c < cols; c++) {
      const l = left[c] ?? 0
      const rr = right[c] ?? 0
      const idx = row + c

      const neighbours =
        (grid[up + l] ?? 0) +
        (grid[up + c] ?? 0) +
        (grid[up + rr] ?? 0) +
        (grid[row + l] ?? 0) +
        (grid[row + rr] ?? 0) +
        (grid[down + l] ?? 0) +
        (grid[down + c] ?? 0) +
        (grid[down + rr] ?? 0)

      const alive = grid[idx] ?? 0
      const value =
        neighbours === 3 || (alive === 1 && neighbours === 2) ? 1 : 0

      next[idx] = value
      if (value !== alive) changed = true
    }
  }

  return { grid: next, changed }
}

/**
 * Cell-by-cell equality. Stable grids (block, boat, loaf, beehive) all
 * return true from step 1. Oscillators (blinker, pulsar) return false
 * between consecutive phases. Dead grids return true (empty === empty).
 */
export function gridsEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}
