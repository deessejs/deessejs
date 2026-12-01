"use client"

import { useMemo, type CSSProperties } from "react"

import { finiteInRange, useAsciiAquarium } from "@/hooks/use-ascii-aquarium"

export interface AsciiAquariumProps {
  /** Page colour behind the grid. */
  background?: string
  /** Colour of the faint cell grid lines. */
  gridColor?: string
  /** Body colours of the four fish. */
  colors?: string[]
  /** Colour the brightest scale tiles flare toward. */
  highlight?: string
  /** Colour of the drifting dash shoals. */
  shoalColor?: string
  /** Colour of the tiny fish that school between the big ones. */
  minnowColor?: string
  /** Colour of the dimmer lone minnows. */
  driftColor?: string
  /** Colour of the wake dots left behind each fish. */
  wakeColor?: string
  /** Colour of the bubbles. */
  bubbleColor?: string
  /** Width of one character cell in CSS pixels. */
  cellWidth?: number
  /** Height of one character cell in CSS pixels. */
  cellHeight?: number
  /** Playback speed. 1 is the original pace, 0.5 half as fast. */
  speed?: number
  /** Character frames per second. The original runs at 24. */
  fps?: number
  /** Font stack for the glyphs. Keep it monospaced. */
  font?: string
  /** Pointer and click play: shoals scatter, the nearest fish shies away, a click lets out bubbles. */
  interactive?: boolean
  /** Freeze the animation on the current frame. */
  paused?: boolean
  /** Accessible name of the scene. */
  ariaLabel?: string
  /** Extra class name for the root element. */
  className?: string
  /** Extra inline styles for the root element. */
  style?: CSSProperties
}

const DEFAULT_A11Y_LABEL = "An aquarium drawn in text characters"
const DEFAULT_COLORS = ["#c08a52", "#d08a38", "#5a8cbe", "#2a30d8"]

export function AsciiAquarium({
  ariaLabel = DEFAULT_A11Y_LABEL,
  className,
  style,
  ...options
}: AsciiAquariumProps) {
  const sceneOptions = useMemo(
    () => ({
      background: options.background ?? "#000000",
      gridColor: options.gridColor ?? "#0b0b0c",
      colors: options.colors ?? DEFAULT_COLORS,
      highlight: options.highlight ?? "#eaf3fb",
      shoalColor: options.shoalColor ?? "#a9a9ab",
      minnowColor: options.minnowColor ?? "#b6b6bd",
      driftColor: options.driftColor ?? "#5d61a8",
      wakeColor: options.wakeColor ?? "#8a8a8c",
      bubbleColor: options.bubbleColor ?? "#e6e6ea",
      cellWidth: finiteInRange(options.cellWidth ?? 10, 10, 4, 48),
      cellHeight: finiteInRange(options.cellHeight ?? 14.25, 14.25, 6, 64),
      speed: finiteInRange(options.speed ?? 1, 1, 0, 4),
      fps: finiteInRange(options.fps ?? 24, 24, 1, 60),
      font:
        options.font ??
        "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      interactive: options.interactive ?? true,
      paused: options.paused ?? false,
    }),
    [
      options.background,
      options.gridColor,
      options.colors,
      options.highlight,
      options.shoalColor,
      options.minnowColor,
      options.driftColor,
      options.wakeColor,
      options.bubbleColor,
      options.cellWidth,
      options.cellHeight,
      options.speed,
      options.fps,
      options.font,
      options.interactive,
      options.paused,
    ]
  )
  const { rootRef, canvasRef } = useAsciiAquarium(sceneOptions)

  return (
    <div
      ref={rootRef}
      className={className}
      role="img"
      aria-label={ariaLabel}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        minHeight: 360,
        overflow: "hidden",
        background: sceneOptions.background,
        touchAction: "pan-y",
        ...style,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, display: "block" }}
      />
    </div>
  )
}

export default AsciiAquarium
