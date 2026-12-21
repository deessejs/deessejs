import * as React from "react"
import { useMemo } from "react"
import { CELL_SIZE } from "@/components/footers/conway-grid-model"

type LiveCellsProps = {
  grid: Uint8Array
  cols: number
  rows: number
  columnOpacity: Float64Array
}

export const LiveCells = React.memo(function LiveCells({
  grid,
  cols,
  rows,
  columnOpacity,
}: LiveCellsProps) {
  const paths = useMemo(() => {
    if (cols === 0 || rows === 0 || grid.length !== cols * rows)
      return [] as Array<{ col: number; d: string }>
    const out: Array<{ col: number; d: string }> = []
    for (let c = 0; c < cols; c++) {
      const x = c * CELL_SIZE
      const commands: string[] = []
      for (let r = 0; r < rows; r++) {
        if (grid[r * cols + c] !== 1) continue
        const y = r * CELL_SIZE
        commands.push(`M${x},${y}h${CELL_SIZE}v${CELL_SIZE}h-${CELL_SIZE}Z`)
      }
      if (commands.length > 0) {
        out.push({ col: c, d: commands.join("") })
      }
    }
    return out
  }, [grid, cols, rows])

  return (
    <g fill="currentColor" pointerEvents="none">
      {paths.map(({ col, d }) => (
        <path key={col} d={d} fillOpacity={columnOpacity[col] ?? 0} />
      ))}
    </g>
  )
})
