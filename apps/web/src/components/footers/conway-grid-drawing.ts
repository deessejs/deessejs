export function pointerToCell(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  cols: number,
  rows: number
): { col: number; row: number } | null {
  if (cols <= 0 || rows <= 0) return null
  if (rect.width <= 0 || rect.height <= 0) return null
  const x = clientX - rect.left
  const y = clientY - rect.top
  if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null
  const col = Math.floor((x / rect.width) * cols)
  const row = Math.floor((y / rect.height) * rows)
  if (!Number.isInteger(col) || !Number.isInteger(row)) return null
  if (col < 0 || col >= cols || row < 0 || row >= rows) return null
  return { col, row }
}

/**
 * Bresenham line algorithm between two grid cells. Returns the list of
 * cells along the inclusive segment `[x0, y0] .. [x1, y1]`. Iteration
 * count is bounded by `dx + dy + 2` so a malformed input cannot
 * infinite-loop.
 */
export function drawLine(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): Array<[number, number]> {
  if (x0 === x1 && y0 === y1) return [[x0, y0]]
  const cells: Array<[number, number]> = [[x0, y0]]
  const dx = Math.abs(x1 - x0)
  const dy = Math.abs(y1 - y0)
  const sx = x0 < x1 ? 1 : -1
  const sy = y0 < y1 ? 1 : -1
  let err = dx - dy
  let x = x0
  let y = y0
  const maxIter = dx + dy + 2
  let i = 0
  while (i++ < maxIter) {
    if (x === x1 && y === y1) break
    const e2 = 2 * err
    if (e2 > -dy) {
      err -= dy
      x += sx
    }
    if (e2 < dx) {
      err += dx
      y += sy
    }
    cells.push([x, y])
  }
  return cells
}

/**
 * Seed a grid with radial density. Centre has up to 50% chance of being
 * alive per cell; edges have ~5%. If the random roll produces a fully-dead
 * grid, force a single live cell at `centerIndex` so the band never starts
 * visually empty. An isolated forced cell dies on tick 0, so the band
 * transitions cleanly to an empty final state.
 */
