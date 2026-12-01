import { useEffect, useRef } from "react"
import { FISH, SHOALS } from "@/components/aquarium/ascii-aquarium-data"
import type { AsciiAquariumProps } from "@/components/aquarium/ascii-aquarium"
const WAKE_TILES = 2
const WAKE_TILE_ALPHA = 0.35
const WAKE_DOT_ALPHA = 0.75
const EDGE_LIGHT = 0.86
const HIGHLIGHT_POSITION = [0.14, 0.14, 0.13, 0.13]
const HIGHLIGHT_DEPTH = [0.5, 0.5, 0.45, 0.5]
const HIGHLIGHT_START = [20, 20, 30, 20]
const HIGHLIGHT_END = [110, 120, 130, 110]
const BUBBLE_SIDES = [12, 16, 24, 16]
const STILL_AT = 2
const FACE = 0.9
const SPINE_START = -30
const SPINE_STEP = 3
const SPINE_SAMPLES = 110
const KEYFRAME_STEP = 3
const LOOP_FRAMES = 908
const WORLD_WIDTH = 1276.8
const WORLD_HEIGHT = 683
const WAKE_HISTORY = 16
const GLYPHS = ["S", "t", "%", "X", "$", "S", "t", "%", "X", ";", "c", "S"]
const HIGHLIGHT_GLYPHS = ["@", "8", "@", "8", "%"]
function tileBrightness(random: number) {
  if (random < 0.1) return 0.55 + random * 0.6
  if (random < 0.25) return 0.61 + (random - 0.1) * 1.2
  if (random < 0.5) return 0.79 + (random - 0.25) * 0.84
  if (random < 0.75) return 1 + (random - 0.5) * 0.5
  return 1.12 + (random - 0.75) * 0.8
}
type RGB = [number, number, number]
type Decoded = {
  poses: Float32Array[]
  bottom: Float32Array[]
  top: Float32Array[]
  strokes: Float32Array[]
  shade: Float32Array[]
  shoals: Array<{
    kind: number
    count: number
    sx: number
    sy: number
    seed: number
    path: Float32Array
  }>
}
type SceneOptions = Required<
  Pick<
    AsciiAquariumProps,
    | "background"
    | "gridColor"
    | "colors"
    | "highlight"
    | "shoalColor"
    | "minnowColor"
    | "driftColor"
    | "wakeColor"
    | "bubbleColor"
    | "cellWidth"
    | "cellHeight"
    | "speed"
    | "fps"
    | "font"
    | "interactive"
    | "paused"
  >
>
let decodedData: Decoded | null = null
function readArrayValue<T>(values: ArrayLike<T>, index: number): T {
  const value = values[index]
  if (value === undefined)
    throw new RangeError("Aquarium animation data index is out of bounds")
  return value
}
function finiteInRange(
  value: number,
  fallback: number,
  min: number,
  max: number
) {
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
}
function decodeInt16(value: string) {
  const bytes = atob(value)
  const result = new Int16Array(bytes.length >> 1)
  for (let index = 0; index < result.length; index++) {
    const raw =
      bytes.charCodeAt(index * 2) | (bytes.charCodeAt(index * 2 + 1) << 8)
    result[index] = raw > 32767 ? raw - 65536 : raw
  }
  return result
}
function hash(a: number, b: number, c: number) {
  let value =
    Math.imul(a | 0, 374761393) ^
    Math.imul(b | 0, 668265263) ^
    Math.imul(c | 0, 2246822519)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  value ^= value >>> 16
  return (value >>> 0) / 4294967296
}
function parseColor(color: string): RGB {
  const value = color.trim()
  if (value.startsWith("#")) {
    const hex =
      value.length <= 5
        ? value
            .slice(1, 4)
            .split("")
            .map((part) => part + part)
            .join("")
        : value.slice(1, 7)
    return [
      Number.parseInt(hex.slice(0, 2), 16),
      Number.parseInt(hex.slice(2, 4), 16),
      Number.parseInt(hex.slice(4, 6), 16),
    ]
  }
  const channels = value.match(/[\d.]+/g)
  return channels && channels.length >= 3
    ? [
        +readArrayValue(channels, 0),
        +readArrayValue(channels, 1),
        +readArrayValue(channels, 2),
      ]
    : [128, 128, 128]
}
function rgbString(red: number, green: number, blue: number, alpha = 1) {
  return alpha >= 1
    ? `rgb(${red | 0},${green | 0},${blue | 0})`
    : `rgba(${red | 0},${green | 0},${blue | 0},${alpha.toFixed(3)})`
}
function tone(base: RGB, brightness: number, highlight: RGB): RGB {
  const exponent = 1 / Math.pow(Math.max(0.05, Math.min(brightness, 1.6)), 0.7)
  const output: RGB = [0, 0, 0]
  for (let channel = 0; channel < 3; channel++) {
    output[channel] = Math.min(
      255,
      255 *
        Math.min(brightness, 1.25) *
        Math.pow(readArrayValue(base, channel) / 255, exponent)
    )
  }
  if (brightness > 1.3) {
    const mix = Math.min(1, (brightness - 1.3) / 0.5)
    for (let channel = 0; channel < 3; channel++) {
      output[channel] =
        readArrayValue(output, channel) +
        (readArrayValue(highlight, channel) - readArrayValue(output, channel)) *
          mix
    }
  }
  return output
}
function decodeAnimationData(): Decoded {
  if (decodedData) return decodedData
  const poses: Float32Array[] = []
  const bottom: Float32Array[] = []
  const top: Float32Array[] = []
  const shade: Float32Array[] = []
  const strokes: Float32Array[] = []
  for (const fish of FISH) {
    const rawPose = decodeInt16(fish.pose)
    const pose = new Float32Array(rawPose.length)
    for (let index = 0; index < rawPose.length / 5; index++) {
      pose[index * 5] = readArrayValue(rawPose, index * 5) / 2
      pose[index * 5 + 1] = readArrayValue(rawPose, index * 5 + 1) / 2
      pose[index * 5 + 2] = readArrayValue(rawPose, index * 5 + 2) / 2000
      pose[index * 5 + 3] = readArrayValue(rawPose, index * 5 + 3) / 1e5
      pose[index * 5 + 4] = readArrayValue(rawPose, index * 5 + 4) / 1e5
    }
    poses.push(pose)
    const rawShape = decodeInt16(fish.shape)
    const shapeBottom = new Float32Array(SPINE_SAMPLES)
    const shapeTop = new Float32Array(SPINE_SAMPLES)
    const shapeShade = new Float32Array(SPINE_SAMPLES)
    for (let index = 0; index < SPINE_SAMPLES; index++) {
      shapeBottom[index] =
        readArrayValue(rawShape, index) === -999
          ? 999
          : readArrayValue(rawShape, index)
      shapeTop[index] =
        readArrayValue(rawShape, SPINE_SAMPLES + index) === -999
          ? -999
          : readArrayValue(rawShape, SPINE_SAMPLES + index)
      shapeShade[index] =
        readArrayValue(rawShape, 2 * SPINE_SAMPLES + index) / 100
    }
    bottom.push(shapeBottom)
    top.push(shapeTop)
    shade.push(shapeShade)
    strokes.push(Float32Array.from(decodeInt16(fish.strokes)))
  }
  const shoals = SHOALS.map((shoal) => ({
    kind: shoal.kind,
    count: shoal.count,
    sx: shoal.sx,
    sy: shoal.sy,
    seed: shoal.seed,
    path: Float32Array.from(decodeInt16(shoal.path), (value) => value / 4),
  }))
  decodedData = { poses, bottom, top, shade, strokes, shoals }
  return decodedData
}
function sampleLoop(
  values: Float32Array,
  stride: number,
  keyCount: number,
  position: number,
  output: Float32Array,
  unwrap = -1
) {
  const key = Math.floor(position)
  const fraction = position - key
  const key0 = (((key - 1) % keyCount) + keyCount) % keyCount
  const key1 = ((key % keyCount) + keyCount) % keyCount
  const key2 = (key1 + 1) % keyCount
  const key3 = (key1 + 2) % keyCount
  const fractionSquared = fraction * fraction
  const fractionCubed = fractionSquared * fraction
  for (let channel = 0; channel < stride; channel++) {
    let p0 = readArrayValue(values, key0 * stride + channel)
    const p1 = readArrayValue(values, key1 * stride + channel)
    let p2 = readArrayValue(values, key2 * stride + channel)
    let p3 = readArrayValue(values, key3 * stride + channel)
    if (channel === unwrap) {
      const unwrapAngle = (angle: number, reference: number) =>
        angle - Math.round((angle - reference) / (2 * Math.PI)) * 2 * Math.PI
      p0 = unwrapAngle(p0, p1)
      p2 = unwrapAngle(p2, p1)
      p3 = unwrapAngle(p3, p2)
    }
    output[channel] =
      0.5 *
      (2 * p1 +
        (-p0 + p2) * fraction +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * fractionSquared +
        (-p0 + 3 * p1 - 3 * p2 + p3) * fractionCubed)
  }
}
function useAsciiAquarium(options: SceneOptions) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const clockRef = useRef(0)
  useEffect(() => {
    const root = rootRef.current
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!root || !canvas || !context) return
    const animation = decodeAnimationData()
    const fishCount = animation.poses.length
    const poseKeyCounts = animation.poses.map((pose) => pose.length / 5)
    let width = 0
    let height = 0
    let dpr = 1
    let columns = 0
    let rows = 0
    let scale = 1
    let offsetX = 0
    let offsetY = 0
    let owner = new Int8Array(0)
    let spinePosition = new Float32Array(0)
    let spineDepth = new Float32Array(0)
    let wakeRing: Int8Array[] = []
    let wakeTicks: number[] = []
    const resize = () => {
      const bounds = root.getBoundingClientRect()
      width = Math.max(1, bounds.width)
      height = Math.max(1, bounds.height)
      dpr = Math.min(3, window.devicePixelRatio || 1)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      columns = Math.ceil(width / options.cellWidth) + 1
      rows = Math.ceil(height / options.cellHeight) + 1
      scale = Math.max(width / WORLD_WIDTH, height / WORLD_HEIGHT)
      offsetX = (width - WORLD_WIDTH * scale) / 2
      offsetY = (height - WORLD_HEIGHT * scale) / 2
      owner = new Int8Array(columns * rows)
      spinePosition = new Float32Array(columns * rows)
      spineDepth = new Float32Array(columns * rows)
      wakeRing = Array.from(
        { length: WAKE_HISTORY },
        () => new Int8Array(columns * rows)
      )
      wakeTicks = Array(WAKE_HISTORY).fill(-1e9)
      lastWakeKey = -1
    }
    const spineX = new Float32Array(SPINE_SAMPLES)
    const spineY = new Float32Array(SPINE_SAMPLES)
    const spineCos = new Float32Array(SPINE_SAMPLES)
    const spineSin = new Float32Array(SPINE_SAMPLES)
    const pose = new Float32Array(5)
    const strokeStart = new Float32Array(2)
    const strokeEnd = new Float32Array(2)
    const flinch = new Float32Array(fishCount * 2)
    const pointer = { x: -1e4, y: -1e4, in: false, strength: 0 }
    const bursts: Array<{
      x: number
      y: number
      time: number
    }> = []
    let lastWakeKey = -1
    let drawnTick = -1
    let time = clockRef.current
    let previousFrame: number | null = null
    let animationFrame = 0
    let visible = true
    let onScreen = true
    const reducedMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null
    // The original measured spine rasterization is intentionally one local pass.
    // oxlint-disable sonarjs/cognitive-complexity
    const rasterize = (
      frameTime: number,
      target: Int8Array,
      withDepth: boolean
    ) => {
      target.fill(-1)
      for (let fishIndex = 0; fishIndex < fishCount; fishIndex++) {
        sampleLoop(
          readArrayValue(animation.poses, fishIndex),
          5,
          readArrayValue(poseKeyCounts, fishIndex),
          frameTime / KEYFRAME_STEP,
          pose,
          2
        )
        const headX = readArrayValue(pose, 0)
        const headY = readArrayValue(pose, 1)
        const heading = readArrayValue(pose, 2)
        const bend1 = readArrayValue(pose, 3)
        const bend2 = readArrayValue(pose, 4)
        const shiftX = readArrayValue(flinch, fishIndex * 2)
        const shiftY = readArrayValue(flinch, fishIndex * 2 + 1)
        let centerX = 0
        let centerY = 0
        let minX = 1e9
        let maxX = -1e9
        let minY = 1e9
        let maxY = -1e9
        const headSample = 10
        for (let index = 0; index < SPINE_SAMPLES; index++) {
          const along = SPINE_START + index * SPINE_STEP
          const positiveAlong = Math.max(along, 0)
          const angle =
            heading +
            bend1 * along +
            (bend2 * positiveAlong * positiveAlong) / 300
          spineCos[index] = Math.cos(angle)
          spineSin[index] = Math.sin(angle)
          centerX -= readArrayValue(spineCos, index) * SPINE_STEP
          centerY -= readArrayValue(spineSin, index) * SPINE_STEP
          spineX[index] = centerX
          spineY[index] = centerY
        }
        const baseX = readArrayValue(spineX, headSample)
        const baseY = readArrayValue(spineY, headSample)
        const fishBottom = readArrayValue(animation.bottom, fishIndex)
        const fishTop = readArrayValue(animation.top, fishIndex)
        let reach = 0
        for (let index = 0; index < SPINE_SAMPLES; index++) {
          spineX[index] =
            offsetX +
            (headX + readArrayValue(spineX, index) - baseX + shiftX) * scale
          spineY[index] =
            offsetY +
            (headY + readArrayValue(spineY, index) - baseY + shiftY) * scale
          if (readArrayValue(fishBottom, index) < 900) {
            reach = Math.max(
              reach,
              Math.abs(readArrayValue(fishBottom, index)),
              Math.abs(readArrayValue(fishTop, index))
            )
            minX = Math.min(minX, readArrayValue(spineX, index))
            maxX = Math.max(maxX, readArrayValue(spineX, index))
            minY = Math.min(minY, readArrayValue(spineY, index))
            maxY = Math.max(maxY, readArrayValue(spineY, index))
          }
        }
        const padding = (reach + 4) * scale
        const firstColumn = Math.max(
          0,
          Math.floor((minX - padding) / options.cellWidth)
        )
        const lastColumn = Math.min(
          columns - 1,
          Math.ceil((maxX + padding) / options.cellWidth)
        )
        const firstRow = Math.max(
          0,
          Math.floor((minY - padding) / options.cellHeight)
        )
        const lastRow = Math.min(
          rows - 1,
          Math.ceil((maxY + padding) / options.cellHeight)
        )
        for (let row = firstRow; row <= lastRow; row++) {
          const sampleY = (row + 0.5) * options.cellHeight
          for (let column = firstColumn; column <= lastColumn; column++) {
            const sampleX = (column + 0.5) * options.cellWidth
            let nearest = 0
            let nearestDistance = 1e18
            for (let index = 0; index < SPINE_SAMPLES; index += 4) {
              const dx = sampleX - readArrayValue(spineX, index)
              const dy = sampleY - readArrayValue(spineY, index)
              const distance = dx * dx + dy * dy
              if (distance < nearestDistance) {
                nearestDistance = distance
                nearest = index
              }
            }
            const firstSample = Math.max(0, nearest - 4)
            const lastSample = Math.min(SPINE_SAMPLES - 1, nearest + 4)
            for (let index = firstSample; index <= lastSample; index++) {
              const dx = sampleX - readArrayValue(spineX, index)
              const dy = sampleY - readArrayValue(spineY, index)
              const distance = dx * dx + dy * dy
              if (distance < nearestDistance) {
                nearestDistance = distance
                nearest = index
              }
            }
            if (nearest === 0 || nearest === SPINE_SAMPLES - 1) continue
            const localX = (sampleX - readArrayValue(spineX, nearest)) / scale
            const localY = (sampleY - readArrayValue(spineY, nearest)) / scale
            const depth =
              -localX * readArrayValue(spineSin, nearest) +
              localY * readArrayValue(spineCos, nearest)
            const along =
              SPINE_START +
              nearest * SPINE_STEP -
              (localX * readArrayValue(spineCos, nearest) +
                localY * readArrayValue(spineSin, nearest))
            const shapeIndex = Math.round((along - SPINE_START) / SPINE_STEP)
            if (
              shapeIndex < 0 ||
              shapeIndex >= SPINE_SAMPLES ||
              depth < readArrayValue(fishBottom, shapeIndex) ||
              depth > readArrayValue(fishTop, shapeIndex)
            ) {
              continue
            }
            const cell = row * columns + column
            target[cell] = fishIndex
            if (withDepth) {
              spinePosition[cell] = along
              spineDepth[cell] =
                (depth - readArrayValue(fishBottom, shapeIndex)) /
                Math.max(
                  1,
                  readArrayValue(fishTop, shapeIndex) -
                    readArrayValue(fishBottom, shapeIndex)
                )
            }
          }
        }
        const strokes = readArrayValue(animation.strokes, fishIndex)
        const markStrokeCell = (x: number, y: number, along: number) => {
          const column = Math.floor(x)
          const row = Math.floor(y)
          if (column < 0 || row < 0 || column >= columns || row >= rows) return
          const cell = row * columns + column
          target[cell] = fishIndex
          if (withDepth) {
            spinePosition[cell] = along
            spineDepth[cell] = 0.2
          }
        }
        const pointOnSpine = (
          along: number,
          depth: number,
          output: Float32Array
        ) => {
          const position = (along - SPINE_START) / SPINE_STEP
          const index = Math.max(
            0,
            Math.min(SPINE_SAMPLES - 2, Math.floor(position))
          )
          const fraction = Math.max(0, Math.min(1, position - index))
          const cosine =
            readArrayValue(spineCos, index) +
            (readArrayValue(spineCos, index + 1) -
              readArrayValue(spineCos, index)) *
              fraction
          const sine =
            readArrayValue(spineSin, index) +
            (readArrayValue(spineSin, index + 1) -
              readArrayValue(spineSin, index)) *
              fraction
          output[0] =
            (readArrayValue(spineX, index) +
              (readArrayValue(spineX, index + 1) -
                readArrayValue(spineX, index)) *
                fraction -
              sine * depth * scale) /
            options.cellWidth
          output[1] =
            (readArrayValue(spineY, index) +
              (readArrayValue(spineY, index + 1) -
                readArrayValue(spineY, index)) *
                fraction +
              cosine * depth * scale) /
            options.cellHeight
        }
        for (let index = 0; index + 3 < strokes.length; index += 4) {
          const startAlong = readArrayValue(strokes, index)
          const startDepth = readArrayValue(strokes, index + 1)
          const endAlong = readArrayValue(strokes, index + 2)
          const endDepth = readArrayValue(strokes, index + 3)
          const steps = Math.max(
            2,
            Math.ceil(
              Math.hypot(endAlong - startAlong, endDepth - startDepth) / 1.5
            )
          )
          pointOnSpine(startAlong, startDepth, strokeStart)
          markStrokeCell(
            readArrayValue(strokeStart, 0),
            readArrayValue(strokeStart, 1),
            startAlong
          )
          for (let step = 1; step <= steps; step++) {
            const along = startAlong + ((endAlong - startAlong) * step) / steps
            const depth = startDepth + ((endDepth - startDepth) * step) / steps
            pointOnSpine(along, depth, strokeEnd)
            const dx =
              readArrayValue(strokeEnd, 0) - readArrayValue(strokeStart, 0)
            const dy =
              readArrayValue(strokeEnd, 1) - readArrayValue(strokeStart, 1)
            if (Math.abs(dx) >= Math.abs(dy)) {
              const first =
                Math.min(
                  readArrayValue(strokeStart, 0),
                  readArrayValue(strokeEnd, 0)
                ) - 0.5
              const last =
                Math.max(
                  readArrayValue(strokeStart, 0),
                  readArrayValue(strokeEnd, 0)
                ) - 0.5
              for (
                let column = Math.floor(first) + 1;
                column <= Math.floor(last);
                column++
              ) {
                markStrokeCell(
                  column + 0.5,
                  readArrayValue(strokeStart, 1) +
                    (dy * (column + 0.5 - readArrayValue(strokeStart, 0))) / dx,
                  along
                )
              }
            } else {
              const first =
                Math.min(
                  readArrayValue(strokeStart, 1),
                  readArrayValue(strokeEnd, 1)
                ) - 0.5
              const last =
                Math.max(
                  readArrayValue(strokeStart, 1),
                  readArrayValue(strokeEnd, 1)
                ) - 0.5
              for (
                let row = Math.floor(first) + 1;
                row <= Math.floor(last);
                row++
              ) {
                markStrokeCell(
                  readArrayValue(strokeStart, 0) +
                    (dx * (row + 0.5 - readArrayValue(strokeStart, 1))) / dy,
                  row + 0.5,
                  along
                )
              }
            }
            strokeStart[0] = readArrayValue(strokeEnd, 0)
            strokeStart[1] = readArrayValue(strokeEnd, 1)
          }
          markStrokeCell(
            readArrayValue(strokeStart, 0),
            readArrayValue(strokeStart, 1),
            endAlong
          )
        }
      }
    }
    // oxlint-enable sonarjs/cognitive-complexity
    // The renderer preserves the supplied per-cell lighting, wake, shoal, and bubble passes.
    // oxlint-disable-next-line sonarjs/cognitive-complexity
    const draw = (elapsed: number) => {
      const tick = Math.floor(elapsed * options.fps + 1e-6)
      const referenceFrame = (tick * 30) / options.fps
      const loopFrame =
        ((referenceFrame % LOOP_FRAMES) + LOOP_FRAMES) % LOOP_FRAMES
      const flickerTick =
        ((tick % Math.max(1, Math.round((LOOP_FRAMES * options.fps) / 30))) +
          Math.max(1, Math.round((LOOP_FRAMES * options.fps) / 30))) %
        Math.max(1, Math.round((LOOP_FRAMES * options.fps) / 30))
      if (options.interactive) {
        for (let fishIndex = 0; fishIndex < fishCount; fishIndex++) {
          sampleLoop(
            readArrayValue(animation.poses, fishIndex),
            5,
            readArrayValue(poseKeyCounts, fishIndex),
            referenceFrame / KEYFRAME_STEP,
            pose,
            2
          )
          let targetX = 0
          let targetY = 0
          if (pointer.in) {
            const worldX = (pointer.x - offsetX) / scale
            const worldY = (pointer.y - offsetY) / scale
            const dx =
              readArrayValue(pose, 0) -
              60 * Math.cos(readArrayValue(pose, 2)) -
              worldX
            const dy =
              readArrayValue(pose, 1) -
              60 * Math.sin(readArrayValue(pose, 2)) -
              worldY
            const distance = Math.hypot(dx, dy)
            if (distance < 160 && distance > 0.01) {
              const push = (1 - distance / 160) * 46
              targetX = (dx / distance) * push
              targetY = (dy / distance) * push
            }
          }
          flinch[fishIndex * 2] =
            readArrayValue(flinch, fishIndex * 2) +
            (targetX - readArrayValue(flinch, fishIndex * 2)) * 0.12
          flinch[fishIndex * 2 + 1] =
            readArrayValue(flinch, fishIndex * 2 + 1) +
            (targetY - readArrayValue(flinch, fishIndex * 2 + 1)) * 0.12
        }
      }
      if (tick !== lastWakeKey) {
        const freshFrames =
          lastWakeKey < 0 ||
          tick < lastWakeKey ||
          tick - lastWakeKey > WAKE_HISTORY
            ? WAKE_HISTORY
            : tick - lastWakeKey
        for (let frameOffset = freshFrames; frameOffset >= 1; frameOffset--) {
          const wakeKey = tick - frameOffset
          const slot = ((wakeKey % WAKE_HISTORY) + WAKE_HISTORY) % WAKE_HISTORY
          if (readArrayValue(wakeTicks, slot) === wakeKey) continue
          rasterize(
            (wakeKey * 30) / options.fps,
            readArrayValue(wakeRing, slot),
            false
          )
          wakeTicks[slot] = wakeKey
        }
        lastWakeKey = tick
      }
      rasterize(referenceFrame, owner, true)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      context.fillStyle = options.background
      context.fillRect(0, 0, width, height)
      context.fillStyle = options.gridColor
      for (let column = 0; column <= columns; column++) {
        context.fillRect(
          Math.round(column * options.cellWidth),
          0,
          1 / dpr,
          height
        )
      }
      for (let row = 0; row <= rows; row++) {
        context.fillRect(
          0,
          Math.round(row * options.cellHeight),
          width,
          1 / dpr
        )
      }
      const fishColors = options.colors.map(parseColor)
      while (fishColors.length < fishCount)
        fishColors.push(fishColors.at(-1) ?? [200, 140, 70])
      const highlight = parseColor(options.highlight)
      const wakeColor = parseColor(options.wakeColor)
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const cell = row * columns + column
          if (readArrayValue(owner, cell) >= 0) continue
          let age = 0
          let fishIndex = -1
          for (let historyAge = 1; historyAge <= WAKE_HISTORY; historyAge++) {
            const slot =
              (((tick - historyAge) % WAKE_HISTORY) + WAKE_HISTORY) %
              WAKE_HISTORY
            if (readArrayValue(wakeTicks, slot) !== tick - historyAge) break
            const occupant = readArrayValue(
              readArrayValue(wakeRing, slot),
              cell
            )
            if (occupant >= 0) {
              age = historyAge
              fishIndex = occupant
              break
            }
          }
          if (fishIndex < 0) continue
          const x = column * options.cellWidth
          const y = row * options.cellHeight
          if (age <= WAKE_TILES) {
            const [red, green, blue] = readArrayValue(fishColors, fishIndex)
            const alpha = WAKE_TILE_ALPHA * (1 - (age - 1) / WAKE_TILES)
            context.fillStyle = rgbString(red, green, blue, alpha)
            context.fillRect(
              x + 1,
              y + 1,
              options.cellWidth - 1,
              options.cellHeight - 1
            )
          } else {
            const alpha =
              WAKE_DOT_ALPHA *
              (1 - (age - WAKE_TILES) / (WAKE_HISTORY - WAKE_TILES + 1))
            if (hash(column, row, flickerTick) < 0.12) continue
            context.fillStyle = rgbString(...wakeColor, alpha)
            context.fillRect(
              x + options.cellWidth / 2 - 1,
              y + options.cellHeight / 2 - 1,
              2,
              2
            )
          }
        }
      }
      const shoalColor = parseColor(options.shoalColor)
      const minnowColor = parseColor(options.minnowColor)
      const driftColor = parseColor(options.driftColor)
      context.textAlign = "center"
      context.textBaseline = "middle"
      const pointerX = pointer.in && options.interactive ? pointer.x : -1e4
      const pointerY = pointer.in && options.interactive ? pointer.y : -1e4
      const shoalCenter = new Float32Array(3)
      for (
        let shoalIndex = 0;
        shoalIndex < animation.shoals.length;
        shoalIndex++
      ) {
        const shoal = readArrayValue(animation.shoals, shoalIndex)
        const keys = shoal.path.length / 3
        sampleLoop(
          shoal.path,
          3,
          keys,
          (loopFrame / LOOP_FRAMES) * keys,
          shoalCenter
        )
        const centerX = offsetX + readArrayValue(shoalCenter, 0) * scale
        const centerY = offsetY + readArrayValue(shoalCenter, 1) * scale
        const color =
          shoal.kind === 0
            ? shoalColor
            : shoal.kind === 1
              ? minnowColor
              : driftColor
        if (shoal.kind !== 0)
          context.font = `600 ${Math.round(options.cellHeight * 0.64)}px ${options.font}`
        for (
          let minnow = 0;
          minnow < Math.min(shoal.count, readArrayValue(shoalCenter, 2));
          minnow++
        ) {
          const normalA = hash(shoal.seed, minnow, 1)
          const normalB = hash(shoal.seed, minnow, 2)
          const phase = hash(shoal.seed, minnow, 3) * 6.2832
          const radius = Math.sqrt(-2 * Math.log(Math.max(1e-6, normalA)))
          const driftX = radius * Math.cos(6.2832 * normalB)
          const driftY = radius * Math.sin(6.2832 * normalB)
          const seconds = referenceFrame / 30
          const wobble = shoal.kind === 2 ? 5 : 1
          const period = (2 * Math.PI) / (LOOP_FRAMES / 30)
          let x =
            centerX +
            (driftX * shoal.sx +
              Math.sin(seconds * period * (shoal.kind === 2 ? 2 : 9) + phase) *
                6 *
                wobble) *
              scale
          let y =
            centerY +
            (driftY * shoal.sy +
              Math.cos(
                seconds * period * (shoal.kind === 2 ? 3 : 7) + phase * 1.3
              ) *
                4 *
                (shoal.kind === 2 ? 3 : 1)) *
              scale
          const distance = Math.hypot(x - pointerX, y - pointerY)
          if (distance < 110 && distance > 0.01) {
            const push = (1 - distance / 110) * 60 * pointer.strength
            x += ((x - pointerX) / distance) * push
            y += ((y - pointerY) / distance) * push
          }
          const column =
            shoal.kind === 0
              ? Math.floor(x / options.cellWidth)
              : 2 * Math.floor(x / (2 * options.cellWidth))
          const row = Math.floor(y / options.cellHeight)
          if (column < 0 || row < 0 || column >= columns || row >= rows)
            continue
          if (readArrayValue(owner, row * columns + column) >= 0) continue
          const flicker = hash(shoalIndex * 131 + minnow, flickerTick, 7)
          if (flicker < (shoal.kind === 0 ? 0.16 : 0.1)) continue
          const alpha =
            0.55 + 0.45 * hash(shoalIndex * 131 + minnow, flickerTick >> 1, 9)
          context.fillStyle = rgbString(...color, alpha)
          const cellX = column * options.cellWidth
          const cellY = row * options.cellHeight
          if (shoal.kind === 0) {
            const dashWidth = Math.max(3, options.cellWidth * 0.56)
            context.fillRect(
              cellX + (options.cellWidth - dashWidth) / 2,
              cellY + options.cellHeight / 2 - 0.75,
              dashWidth,
              1.5
            )
          } else {
            context.fillText(
              shoal.kind === 1 ? "><" : ">=<",
              cellX + options.cellWidth,
              cellY + options.cellHeight / 2
            )
          }
        }
      }
      context.font = `500 ${Math.round(options.cellHeight * 0.7)}px ${options.font}`
      for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++) {
          const cell = row * columns + column
          const fishIndex = readArrayValue(owner, cell)
          if (fishIndex < 0) continue
          const along = readArrayValue(spinePosition, cell)
          const depth = readArrayValue(spineDepth, cell)
          const shapeIndex = Math.max(
            0,
            Math.min(
              SPINE_SAMPLES - 1,
              Math.round((along - SPINE_START) / SPINE_STEP)
            )
          )
          const edge = Math.min(depth, 1 - depth)
          const scaleX = Math.round(along / 9)
          const scaleY = Math.round(depth * 5)
          const random = hash(
            column * 3 + fishIndex,
            row,
            (flickerTick / 2) | 0
          )
          let brightness = tileBrightness(random)
          brightness *=
            readArrayValue(
              readArrayValue(animation.shade, fishIndex),
              shapeIndex
            ) *
            (EDGE_LIGHT + (1 - EDGE_LIGHT) * Math.min(1, edge * 3.2))
          const highlightProbability =
            readArrayValue(HIGHLIGHT_POSITION, fishIndex) *
            Math.max(
              0,
              1 -
                Math.abs(depth - readArrayValue(HIGHLIGHT_DEPTH, fishIndex)) *
                  2.2
            ) *
            (along > readArrayValue(HIGHLIGHT_START, fishIndex) &&
            along < readArrayValue(HIGHLIGHT_END, fishIndex)
              ? 1
              : 0.2)
          const isHighlight =
            hash(column, row, (flickerTick / 2) | 0) < highlightProbability
          if (isHighlight)
            brightness = 1.45 + 0.35 * hash(column, row, flickerTick + 5)
          const color = readArrayValue(fishColors, fishIndex)
          const x = column * options.cellWidth
          const y = row * options.cellHeight
          const tileWidth = options.cellWidth - 1
          const tileHeight = options.cellHeight - 2
          const rim = tone(color, brightness, highlight)
          context.fillStyle = rgbString(...rim)
          context.fillRect(x + 0.5, y + 1, tileWidth, tileHeight)
          const face = tone(color, brightness * FACE, highlight)
          context.fillStyle = rgbString(...face)
          context.fillRect(x + 1.5, y + 2.2, tileWidth - 2, tileHeight - 2.4)
          const glyphRandom = hash(
            scaleX * 3 + fishIndex * 17,
            scaleY * 5,
            (flickerTick / 3) | 0
          )
          const glyphs = isHighlight ? HIGHLIGHT_GLYPHS : GLYPHS
          const glyph = readArrayValue(
            glyphs,
            Math.floor(glyphRandom * glyphs.length)
          )
          const baseBrightness =
            (0.299 * readArrayValue(color, 0) +
              0.587 * readArrayValue(color, 1) +
              0.114 * readArrayValue(color, 2)) /
            255
          const ink =
            baseBrightness > 0.3 || brightness > 0.72
              ? tone(color, brightness * 0.3, highlight)
              : tone(color, Math.max(1.2, brightness * 1.9), highlight)
          context.fillStyle = rgbString(...ink)
          context.fillText(
            glyph,
            x + options.cellWidth / 2,
            y + options.cellHeight / 2 + 0.5
          )
        }
      }
      const bubbleColor = parseColor(options.bubbleColor)
      context.strokeStyle = rgbString(...bubbleColor, 0.9)
      context.lineWidth = 1.2
      const drawBubble = (column: number, row: number) => {
        if (column < 0 || row < 0 || column >= columns || row >= rows) return
        if (readArrayValue(owner, row * columns + column) >= 0) return
        context.beginPath()
        context.arc(
          column * options.cellWidth + options.cellWidth / 2,
          row * options.cellHeight + options.cellHeight / 2 + 1,
          Math.min(options.cellWidth, options.cellHeight) * 0.2,
          0,
          6.2832
        )
        context.stroke()
      }
      for (let fishIndex = 0; fishIndex < fishCount; fishIndex++) {
        sampleLoop(
          readArrayValue(animation.poses, fishIndex),
          5,
          readArrayValue(poseKeyCounts, fishIndex),
          referenceFrame / KEYFRAME_STEP,
          pose,
          2
        )
        const bubbleCount =
          hash(fishIndex, flickerTick, 21) < 0.55
            ? 1
            : hash(fishIndex, flickerTick, 22) < 0.4
              ? 2
              : 0
        for (let bubble = 0; bubble < bubbleCount; bubble++) {
          const along = -14 + 26 * hash(fishIndex, flickerTick, 30 + bubble)
          const side =
            (hash(fishIndex, flickerTick, 40 + bubble) - 0.5) *
            2 *
            readArrayValue(BUBBLE_SIDES, fishIndex)
          const x =
            readArrayValue(pose, 0) -
            Math.cos(readArrayValue(pose, 2)) * along -
            Math.sin(readArrayValue(pose, 2)) * side +
            readArrayValue(flinch, fishIndex * 2)
          const y =
            readArrayValue(pose, 1) -
            Math.sin(readArrayValue(pose, 2)) * along +
            Math.cos(readArrayValue(pose, 2)) * side +
            readArrayValue(flinch, fishIndex * 2 + 1)
          drawBubble(
            Math.floor((offsetX + x * scale) / options.cellWidth),
            Math.floor((offsetY + y * scale) / options.cellHeight)
          )
        }
      }
      for (let index = bursts.length - 1; index >= 0; index--) {
        const burst = readArrayValue(bursts, index)
        const age = elapsed - burst.time
        if (age > 1.6 || age < 0) {
          bursts.splice(index, 1)
          continue
        }
        for (let bubble = 0; bubble < 7; bubble++) {
          const rise = age * (60 + 50 * hash(index, bubble, 3))
          const sway = Math.sin(age * 5 + bubble) * 8
          if (hash(bubble, Math.floor(age * options.fps), 5) < 0.2) continue
          drawBubble(
            Math.floor((burst.x + sway + (bubble - 3) * 6) / options.cellWidth),
            Math.floor((burst.y - rise - bubble * 4) / options.cellHeight)
          )
        }
      }
    }
    const frame = (timestamp: number) => {
      animationFrame = 0
      if (previousFrame === null) previousFrame = timestamp
      const delta = (timestamp - previousFrame) / 1000
      previousFrame = timestamp
      if (!options.paused) time += Math.max(0, delta) * options.speed
      clockRef.current = time
      pointer.strength += ((pointer.in ? 1 : 0) - pointer.strength) * 0.1
      const tick = Math.floor(time * options.fps + 1e-6)
      if (
        tick !== drawnTick ||
        pointer.in ||
        pointer.strength > 0.01 ||
        bursts.length > 0
      ) {
        drawnTick = tick
        draw(time)
      }
      schedule()
    }
    const schedule = () => {
      if (animationFrame) return
      if (!visible || !onScreen || options.paused || options.speed === 0) return
      if (reducedMotion?.matches) return
      animationFrame = requestAnimationFrame(frame)
    }
    const drawStill = () => {
      if (reducedMotion?.matches) {
        time = STILL_AT
        clockRef.current = time
        draw(time)
      }
    }
    resize()
    if (reducedMotion?.matches) drawStill()
    else {
      draw(time)
      schedule()
    }
    const resizeObserver = new ResizeObserver(() => {
      resize()
      drawnTick = -1
      draw(time)
    })
    resizeObserver.observe(root)
    const intersectionObserver = new IntersectionObserver((entries) => {
      onScreen = readArrayValue(entries, 0)?.isIntersecting ?? true
      previousFrame = null
      schedule()
    })
    intersectionObserver.observe(root)
    const onVisibilityChange = () => {
      visible = document.visibilityState !== "hidden"
      previousFrame = null
      if (!visible && animationFrame) cancelAnimationFrame(animationFrame)
      if (!visible) animationFrame = 0
      schedule()
    }
    document.addEventListener("visibilitychange", onVisibilityChange)
    const onMotionChange = () => {
      if (reducedMotion?.matches) {
        if (animationFrame) cancelAnimationFrame(animationFrame)
        animationFrame = 0
        drawStill()
      } else {
        previousFrame = null
        schedule()
      }
    }
    reducedMotion?.addEventListener("change", onMotionChange)
    const localPoint = (event: PointerEvent) => {
      const bounds = root.getBoundingClientRect()
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top }
    }
    const onPointerMove = (event: PointerEvent) => {
      const point = localPoint(event)
      pointer.x = point.x
      pointer.y = point.y
      pointer.in = true
    }
    const onPointerLeave = () => {
      pointer.in = false
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!options.interactive) return
      const point = localPoint(event)
      bursts.push({ x: point.x, y: point.y, time })
      if (bursts.length > 6) bursts.shift()
      if (reducedMotion?.matches) draw(time)
    }
    root.addEventListener("pointermove", onPointerMove)
    root.addEventListener("pointerleave", onPointerLeave)
    root.addEventListener("pointerdown", onPointerDown)
    return () => {
      if (animationFrame) cancelAnimationFrame(animationFrame)
      resizeObserver.disconnect()
      intersectionObserver.disconnect()
      document.removeEventListener("visibilitychange", onVisibilityChange)
      reducedMotion?.removeEventListener("change", onMotionChange)
      root.removeEventListener("pointermove", onPointerMove)
      root.removeEventListener("pointerleave", onPointerLeave)
      root.removeEventListener("pointerdown", onPointerDown)
    }
  }, [options])
  return { rootRef, canvasRef }
}
export { useAsciiAquarium, finiteInRange }
