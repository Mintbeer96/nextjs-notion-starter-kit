import { useEffect, useRef, useState } from 'react'

import styles from './BlogHome.module.css'

// Sample a height field and project it onto two isometric axes. Drawing the
// farthest cells first keeps the grid on the back slopes out of sight.
function elevation(x: number, y: number) {
  const peak = (u: number, v: number, radius: number) =>
    Math.exp(-((x - u) ** 2 + (y - v) ** 2) / radius)
  const ridge =
    1.02 * peak(-0.13, -0.19, 0.105) +
    0.67 * peak(0.28, -0.48, 0.09) +
    0.58 * peak(-0.56, 0.15, 0.11) +
    0.38 * peak(0.53, 0.13, 0.1) +
    0.29 * peak(0.05, 0.48, 0.09)
  const rock = Math.abs(
    Math.sin(10 * x + 3 * Math.cos(5 * y)) + Math.cos(y * 13 - x * 4)
  )
  return (
    (ridge * (1.02 - rock * 0.13 + 0.054 * Math.sin(29 * x + 15 * y)) +
      0.035 * (1 + Math.sin(8 * x + 4 * y)) * (1 + Math.cos(8 * y))) *
    115
  )
}

function draw(canvas: HTMLCanvasElement, shaded: boolean, dark: boolean) {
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
  const n = 40
  const grid = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const u = (i * 2) / n - 1
      const v = (j * 2) / n - 1
      const z = elevation(u, v)
      return { x: 230 + (u - v) * 102, y: 162 + (u + v) * 51 - z, z }
    })
  )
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
  useEffect(() => {
    if (ref.current) draw(ref.current, shaded, dark)
  }, [shaded, dark])
  return (
    <button
      className={styles.terrain}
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
  )
}
