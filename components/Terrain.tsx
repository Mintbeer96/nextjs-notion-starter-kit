import { useEffect, useMemo, useRef, useState } from 'react'

import { terrainGrid } from '@/lib/terrain'

import styles from './BlogHome.module.css'

const storageKey = 'mintbeer.terrain.seed.v1'

function loadSeed() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved && /^[0-9a-f]{8}$/.test(saved)) return saved
  } catch {
    // Storage can be disabled, so keep the seed in component state.
  }
  return newSeed()
}

function newSeed() {
  const bits = crypto.getRandomValues(new Uint32Array(1))[0]!
  const seed = bits.toString(16).padStart(8, '0')
  try {
    localStorage.setItem(storageKey, seed)
  } catch {
    // Regeneration still works when storage is unavailable.
  }
  return seed
}

function draw(
  canvas: HTMLCanvasElement,
  grid: ReturnType<typeof terrainGrid>,
  shaded: boolean,
  dark: boolean
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const scale = 2
  canvas.width = 460 * scale
  canvas.height = 304 * scale
  ctx.scale(scale, scale)
  const ink = dark ? '#6cdbb7' : '#13705b'
  const ground = dark ? '#101916' : '#fbfcf9'
  ctx.strokeStyle = ink
  ctx.lineWidth = 0.75
  ctx.globalAlpha = 0.32
  ctx.setLineDash([3, 5])
  ctx.beginPath()
  ctx.moveTo(230, 10)
  ctx.lineTo(230, 296)
  ctx.moveTo(4, 162)
  ctx.lineTo(456, 162)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.globalAlpha = 0.6
  for (const x of [22, 438]) {
    for (const y of [44, 265]) {
      ctx.beginPath()
      ctx.moveTo(x - 4, y)
      ctx.lineTo(x + 4, y)
      ctx.moveTo(x, y - 4)
      ctx.lineTo(x, y + 4)
      ctx.stroke()
    }
  }
  ctx.globalAlpha = 1
  const n = grid.length - 1
  type Point = (typeof grid)[number][number]
  const face = (
    points: Point[],
    fill: string,
    stroke: string,
    width: number
  ) => {
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.y)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke()
  }
  for (const row of [grid[n]!, grid.map((r) => r[n]!)]) {
    const bottom = (p: Point) => ({ ...p, y: p.y + p.z + 14 })
    for (let j = 0; j < n; j++) {
      const a = row[j]!,
        b = row[j + 1]!
      face([a, b, bottom(b), bottom(a)], dark ? '#163a31' : '#d4f0e4', ink, 0.6)
    }
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const a = grid[i]![j]!,
        b = grid[i + 1]![j]!,
        c = grid[i + 1]![j + 1]!,
        d = grid[i]![j + 1]!
      const slope = Math.min(
        1,
        Math.max(0, 0.45 + (b.z - d.z) / 22 + (a.z - c.z) / 55)
      )
      const light = dark ? 15 + 32 * slope : 45 + 48 * slope
      const fill = shaded ? 'hsl(162 47% ' + light + '%)' : ground
      face([a, b, c, d], fill, shaded ? fill : ink, shaded ? 1 : 0.78)
    }
  }
}

export function Terrain({ dark }: { dark: boolean }) {
  const [shaded, setShaded] = useState(false)
  const ref = useRef<HTMLCanvasElement>(null)
  const [seed, setSeed] = useState<string>()
  useEffect(() => {
    setSeed(loadSeed())
  }, [])
  const grid = useMemo(
    () => (seed ? terrainGrid(Number.parseInt(seed, 16)) : null),
    [seed]
  )
  useEffect(() => {
    if (ref.current && grid) draw(ref.current, grid, shaded, dark)
  }, [grid, shaded, dark])
  return (
    <div className={styles.terrain}>
      <button
        className={styles.surface}
        type='button'
        aria-label='Shaded terrain'
        aria-pressed={shaded}
        title={shaded ? 'Show wireframe' : 'Show shaded terrain'}
        onClick={() => setShaded(!shaded)}
      >
        <canvas width={920} height={608} ref={ref} aria-hidden='true' />
        <span>
          <svg
            width='14'
            height='14'
            viewBox='0 0 16 16'
            fill='none'
            stroke='currentColor'
            aria-hidden='true'
          >
            <path d='M8 1 15 5V12L8 15 1 12V5Z M1 5 8 9 15 5 M8 9V15' />
          </svg>
          {shaded ? 'Shaded' : 'Wireframe'}
        </span>
      </button>
      <button
        className={styles.seed}
        type='button'
        onClick={() => setSeed(newSeed())}
        title='Generate a new mountain'
        aria-label='Generate a new mountain'
      >
        <svg
          width='14'
          height='14'
          viewBox='0 0 20 20'
          fill='none'
          stroke='currentColor'
          strokeLinecap='round'
          strokeLinejoin='round'
          strokeWidth='1.6'
          aria-hidden='true'
        >
          <path d='M17 8a7 7 0 0 0-12-3L3 7m0-5v5h5M3 12a7 7 0 0 0 12 3l2-2m0 5v-5h-5' />
        </svg>
        <span aria-live='polite'>Seed {seed?.toUpperCase() ?? '--------'}</span>
      </button>
    </div>
  )
}
