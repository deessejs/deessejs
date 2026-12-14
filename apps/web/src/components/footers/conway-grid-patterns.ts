import { INJECTION_ATTEMPTS, INJECTION_MARGIN } from "@/components/footers/conway-grid-config"

export type ConwayPattern = "glider" | "lwss-h" | "r-pentomino"

/**
 * Pre-computed metadata for each pattern. `cells` are the relative
 * coordinates; `width` and `height` are the bounding box dimensions.
 * Computing them once at module load avoids re-scanning the cell
 * lists in `pickInjection` and the reducer.
 */
const PATTERN_META: Readonly<
  Record<
    ConwayPattern,
    {
      cells: ReadonlyArray<readonly [number, number]>
      width: number
      height: number
    }
  >
> = (() => {
  const build = (
    cells: ReadonlyArray<readonly [number, number]>
  ): {
    cells: ReadonlyArray<readonly [number, number]>
    width: number
    height: number
  } => {
    let width = 0
    let height = 0
    for (const [c, r] of cells) {
      if (c + 1 > width) width = c + 1
      if (r + 1 > height) height = r + 1
    }
    return { cells, width, height }
  }
  return {
    glider: build([
      [1, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ]),
    "lwss-h": build([
      [1, 0],
      [4, 0],
      [0, 1],
      [0, 2],
      [4, 2],
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 3],
    ]),
    "r-pentomino": build([
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ]),
  }
})()

export function patternCells(
  pattern: ConwayPattern
): ReadonlyArray<readonly [number, number]> {
  return PATTERN_META[pattern].cells
}

export function patternWidth(pattern: ConwayPattern): number {
  return PATTERN_META[pattern].width
}

export function patternHeight(pattern: ConwayPattern): number {
  return PATTERN_META[pattern].height
}

/**
 * True if the rectangle [x-margin, x+W+margin) × [y-margin, y+H+margin)
 * is fully inside the grid AND fully empty (every cell is 0). The margin
 * is a buffer so the pattern's B3/S23 neighbourhood is unconstrained.
 */
export function canPlaceEmpty(
  grid: Uint8Array,
  cols: number,
  rows: number,
  x: number,
  y: number,
  pattern: ConwayPattern,
  margin: number
): boolean {
  const meta = PATTERN_META[pattern]
  const x0 = x - margin
  const y0 = y - margin
  const x1 = x + meta.width + margin
  const y1 = y + meta.height + margin
  if (x0 < 0 || y0 < 0 || x1 > cols || y1 > rows) return false
  for (let r = y0; r < y1; r++) {
    for (let c = x0; c < x1; c++) {
      if (grid[r * cols + c] === 1) return false
    }
  }
  return true
}

/**
 * Add the pattern's cells to the grid. Returns a new Uint8Array; the
 * original is not mutated. Cells already alive stay alive (additive
 * OR, not XOR). The caller is responsible for verifying the placement
 * is valid via `canPlaceEmpty` first.
 */
export function injectPattern(
  grid: Uint8Array,
  cols: number,
  rows: number,
  x: number,
  y: number,
  pattern: ConwayPattern
): Uint8Array {
  const next = new Uint8Array(grid)
  for (const [dc, dr] of PATTERN_META[pattern].cells) {
    const c = x + dc
    const r = y + dr
    if (r < 0 || r >= rows || c < 0 || c >= cols) continue
    next[r * cols + c] = 1
  }
  return next
}

const PATTERN_KEYS: ReadonlyArray<ConwayPattern> = [
  "glider",
  "lwss-h",
  "r-pentomino",
]

/**
 * Pick a random pattern + position where the pattern can be placed in
 * an empty rectangle (with margin). Returns null if no such placement
 * exists after `maxAttempts` tries. Pure (no Math.random side effect
 * beyond reading from `rng`).
 */
export function pickInjection(
  grid: Uint8Array,
  cols: number,
  rows: number,
  rng: () => number,
  maxAttempts: number = INJECTION_ATTEMPTS
): { pattern: ConwayPattern; x: number; y: number } | null {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const pattern = PATTERN_KEYS[Math.floor(rng() * PATTERN_KEYS.length)]
    if (!pattern) continue
    const meta = PATTERN_META[pattern]
    // Origin bounds: x ∈ [margin, cols - w - margin] inclusive.
    // Position count = cols - w - 2*margin + 1.
    const xRange = cols - meta.width - 2 * INJECTION_MARGIN + 1
    const yRange = rows - meta.height - 2 * INJECTION_MARGIN + 1
    if (xRange <= 0 || yRange <= 0) continue
    const x = Math.floor(rng() * xRange) + INJECTION_MARGIN
    const y = Math.floor(rng() * yRange) + INJECTION_MARGIN
    if (canPlaceEmpty(grid, cols, rows, x, y, pattern, INJECTION_MARGIN)) {
      return { pattern, x, y }
    }
  }
  return null
}
