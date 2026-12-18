// A 32-bit integer mixer gives each sample a repeatable value in [0, 1).
function hash(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 0x100000000
}

function noise(x: number, y: number, seed: number) {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const u = smooth(x - i)
  const v = smooth(y - j)
  const sample = (a: number, b: number) =>
    hash(seed ^ Math.imul(a, 0x1f1f1f1f) ^ Math.imul(b, 0x5f356495))
  const row = (b: number) => (1 - u) * sample(i, b) + u * sample(i + 1, b)
  return (1 - v) * row(j) + v * row(j + 1)
}

export function terrainGrid(seed: number, n = 40) {
  let state = seed
  const random = () => hash((state += 0x9e3779b9))
  const angle = random() * Math.PI * 2
  const peaks = Array.from({ length: 3 + Math.floor(random() * 4) }, (_, k) => {
    const theta = angle + k * 2.4 + random() * 0.8
    const radius = k ? 0.4 + random() * 0.32 : random() * 0.27
    return {
      x: Math.cos(theta) * radius,
      y: Math.sin(theta) * radius,
      width: 0.065 + random() * 0.12,
      height: k ? 0.4 + random() * 0.55 : 1
    }
  })
  const frequency = 2 + random() * 1.8
  const roughness = 0.24 + random() * 0.32

  // Combine broad summits with progressively finer bands of ridged noise.
  function elevation(x: number, y: number) {
    let z = 0
    for (const p of peaks) {
      const d = (x - p.x) ** 2 + (y - p.y) ** 2
      z += p.height * Math.exp(-d / p.width)
    }
    let detail = 0
    for (let octave = 0; octave < 4; octave++) {
      const f = frequency * 2 ** octave
      detail +=
        (0.35 - Math.abs(2 * noise(x * f, y * f, seed + octave) - 1)) /
        2 ** octave
    }
    const edge = Math.max(Math.abs(x), Math.abs(y))
    return (z + 0.06) * (1 + roughness * detail) * (1 - edge ** 6)
  }

  // Fit the highest projected point inside the canvas, even for rear peaks.
  let scale = Infinity
  const margin = 12 + random() * 22
  const points = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => {
      const u = (2 * i) / n - 1
      const v = (2 * j) / n - 1
      const y = 162 + (u + v) * 51
      const z = elevation(u, v)
      if (z > 0) scale = Math.min(scale, (y - margin) / z)
      return { x: 230 + (u - v) * 102, y, z }
    })
  )
  for (const row of points) {
    for (const p of row) {
      p.z *= scale
      p.y -= p.z
    }
  }
  return points
}
