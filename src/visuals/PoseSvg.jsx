import { useMemo } from 'react'
import { buildScene, getMotion, KIND_COLORS, movementPath, ROLE_COLORS } from './skeleton'

const projector = (azimuth) => {
  const a = (azimuth * Math.PI) / 180
  const e = 0.2
  return ([x, y, z]) => {
    const rx = x * Math.cos(a) - z * Math.sin(a)
    const rz = x * Math.sin(a) + z * Math.cos(a)
    return [rx, -(y * Math.cos(e) - rz * Math.sin(e)), rz * Math.cos(e) + y * Math.sin(e)]
  }
}

function boxCorners({ at, size, tilt = 0 }) {
  const r = (tilt * Math.PI) / 180
  const out = []
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const x = (sx * size[0]) / 2
        const y = (sy * size[1]) / 2
        const z = (sz * size[2]) / 2
        out.push([at[0] + x, at[1] + y * Math.cos(r) - z * Math.sin(r), at[2] + y * Math.sin(r) + z * Math.cos(r)])
      }
  return out
}

const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]

/** Fixed framing for a motion so Start / Mid / End are directly comparable. */
function viewBox(exercise, project) {
  const pts = [0, 0.5, 1].flatMap((t) => {
    const scene = buildScene(exercise, t)
    return [...scene.capsules.flatMap((c) => (c.kind === 'cable' || c.kind === 'band' || c.kind === 'frame' ? [c.a] : [c.a, c.b])), ...scene.blobs.map((b) => b.c)]
  })
  const p = pts.map(project)
  const xs = p.map((v) => v[0])
  const ys = p.map((v) => v[1])
  const pad = 0.14
  const w = Math.max(...xs) - Math.min(...xs) + pad * 2
  const h = Math.max(...ys) - Math.min(...ys) + pad * 2
  const size = Math.max(w, h)
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2
  return `${cx - size / 2} ${cy - size / 2} ${size} ${size}`
}

/** A still frame of the figure drawn with SVG. Used for thumbnails, sequences and as a WebGL fallback. */
export function PoseSvg({ exercise, t = 0, arrow = false, className, title }) {
  const view = getMotion(exercise).view
  const project = useMemo(() => projector(view), [view])
  const box = useMemo(() => viewBox(exercise, project), [exercise, project])
  const { shapes, path } = useMemo(() => {
    const scene = buildScene(exercise, t)
    const items = []
    for (const b of scene.boxes) {
      const corners = boxCorners(b).map(project)
      FACES.forEach((face, i) => {
        const pts = face.map((k) => corners[k])
        items.push({ z: pts.reduce((s, p) => s + p[2], 0) / 4 - 0.02, el: <polygon key={`x${items.length}-${i}`} points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} fill={KIND_COLORS.box} stroke="#59627a" strokeWidth="0.004" /> })
      })
    }
    for (const c of scene.capsules) {
      const a = project(c.a)
      const b = project(c.b)
      items.push({ z: (a[2] + b[2]) / 2, el: <line key={`c${items.length}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={KIND_COLORS[c.kind]} strokeWidth={c.r * 2} strokeLinecap="round" /> })
    }
    for (const m of scene.blobs) {
      const c = project(m.c)
      // Project the ellipsoid's axes to a 2D ellipse.
      let xx = 0
      let xy = 0
      let yy = 0
      m.axes.forEach((axis, i) => {
        const o = project([0, 0, 0])
        const p = project(axis)
        const dx = (p[0] - o[0]) * m.r[i]
        const dy = (p[1] - o[1]) * m.r[i]
        xx += dx * dx
        xy += dx * dy
        yy += dy * dy
      })
      const mean = (xx + yy) / 2
      const diff = Math.hypot((xx - yy) / 2, xy)
      const angle = (Math.atan2(2 * xy, xx - yy) / 2) * (180 / Math.PI)
      const active = m.kind in ROLE_COLORS
      items.push({
        // Working muscles are lifted slightly so they read through nearby limbs.
        z: c[2] + (m.kind === 'primary' ? 0.06 : active ? 0.015 : 0),
        el: (
          <ellipse
            key={`m${items.length}`}
            cx={c[0]}
            cy={c[1]}
            rx={Math.sqrt(mean + diff)}
            ry={Math.sqrt(Math.max(mean - diff, 1e-6))}
            transform={`rotate(${angle} ${c[0]} ${c[1]})`}
            fill={KIND_COLORS[m.kind]}
            stroke={m.muscle ? 'rgba(15,20,30,0.35)' : 'none'}
            strokeWidth="0.004"
          />
        ),
      })
    }
    const route = arrow ? movementPath(exercise)?.map(project) : null
    return { shapes: items.sort((a, b) => a.z - b.z).map((i) => i.el), path: route }
  }, [exercise, t, arrow, project])

  let head = null
  if (path) {
    const [x, y] = path.at(-1)
    const [px, py] = path.at(-3)
    const a = Math.atan2(y - py, x - px)
    const wing = (d) => `${x - 0.07 * Math.cos(a + d)},${y - 0.07 * Math.sin(a + d)}`
    head = <polygon points={`${x},${y} ${wing(0.45)} ${wing(-0.45)}`} className="fill-accent" />
  }

  return (
    <svg viewBox={box} className={className} role="img" aria-label={title ?? `${exercise.name} position`}>
      {shapes}
      {path && <polyline points={path.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="none" className="stroke-accent" strokeWidth="0.018" strokeDasharray="0.045 0.03" strokeLinecap="round" />}
      {head}
    </svg>
  )
}
