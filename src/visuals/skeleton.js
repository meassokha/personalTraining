/**
 * Pose solver for the demonstration figure. Turns a motion + phase into drawable primitives
 * (capsules, ellipsoids, boxes) shared by the 3D viewer and the SVG frames.
 */
import { MOTIONS } from './motions'

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const len = (a) => Math.hypot(a[0], a[1], a[2])
export const norm = (a) => {
  const l = len(a)
  return l > 1e-6 ? mul(a, 1 / l) : [0, 1, 0]
}
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const mix = (a, b, t) => a + (b - a) * t
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const sum = (...v) => v.reduce(add, [0, 0, 0])
/** Component of v perpendicular to unit axis u; falls back when parallel. */
const perp = (v, u, fallback) => {
  const p = sub(v, mul(u, dot(v, u)))
  return len(p) > 1e-4 ? norm(p) : norm(sub(fallback, mul(u, dot(fallback, u))))
}

const SIZE = { upperArm: 0.3, forearm: 0.28, thigh: 0.43, shin: 0.43, spine: 0.26, shoulder: 0.19, hip: 0.1 }

/** Offsets from the shoulder move on arcs, so raises and curls keep natural limb length. */
const arcMix = (a, b, t) => {
  const length = mix(len(a), len(b), t)
  return mul(norm(mix3(norm(a), norm(b), t)), length)
}

export function interpolate(motion, t) {
  const { start: a, end: b } = motion
  const keys = new Set([...Object.keys(a), ...Object.keys(b)])
  const out = {}
  for (const key of keys) {
    const fallback = key.endsWith('L') ? key.slice(0, -1) : key
    const x = a[key] ?? a[fallback]
    const y = b[key] ?? b[fallback]
    if (typeof x === 'number') out[key] = mix(x, y, t)
    else out[key] = key === 'hand' || key === 'handL' ? arcMix(x, y, t) : mix3(x, y, t)
  }
  return out
}

const rotZ = (v, deg) => {
  const r = (deg * Math.PI) / 180
  return [v[0] * Math.cos(r) - v[1] * Math.sin(r), v[0] * Math.sin(r) + v[1] * Math.cos(r), v[2]]
}

function torsoFrame(pitch, roll) {
  const r = (pitch * Math.PI) / 180
  const up = rotZ([0, Math.cos(r), Math.sin(r)], roll)
  const fwd = rotZ([0, -Math.sin(r), Math.cos(r)], roll)
  return { up, fwd, lat: cross(up, fwd) }
}

/** Two-bone inverse kinematics. */
function solveLimb(root, target, l1, l2, hint) {
  const delta = sub(target, root)
  const d = Math.min(l1 + l2 - 0.001, Math.max(Math.abs(l1 - l2) + 0.001, len(delta)))
  const u = norm(delta)
  const bend = perp(hint, u, [0, 0, 1])
  const cos = Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))
  const joint = sum(root, mul(u, l1 * cos), mul(bend, l1 * Math.sqrt(1 - cos * cos)))
  return { joint, end: add(root, mul(u, d)), bend }
}

export function solve(pose) {
  const pelvis = pose.pelvis
  const low = torsoFrame(pose.pitch, pose.roll)
  const upRaw = torsoFrame(pose.pitch + pose.curl, pose.roll)
  const tw = (pose.twist * Math.PI) / 180
  const high = {
    up: upRaw.up,
    lat: add(mul(upRaw.lat, Math.cos(tw)), mul(upRaw.fwd, -Math.sin(tw))),
    fwd: add(mul(upRaw.fwd, Math.cos(tw)), mul(upRaw.lat, Math.sin(tw))),
  }
  const mid = add(pelvis, mul(low.up, SIZE.spine))
  const neck = add(mid, mul(high.up, SIZE.spine))
  const head = add(neck, mul(high.up, 0.17))
  const inTorso = (v, side) => sum(mul(high.lat, side * v[0]), mul(high.up, v[1]), mul(high.fwd, v[2]))

  const sides = {}
  for (const [name, side] of [['R', -1], ['L', 1]]) {
    const pick = (key) => (name === 'L' ? (pose[`${key}L`] ?? pose[key]) : pose[key])
    const shoulder = sum(neck, mul(high.up, -0.045 + pose.shrug), mul(high.lat, side * SIZE.shoulder))
    const hip = add(pelvis, mul(low.lat, side * SIZE.hip))
    const world = name === 'L' ? (pose.handLW ?? (pose.handL ? null : pose.handW)) : pose.handW
    const handTarget = world ? [side * world[0], world[1], world[2]] : add(shoulder, inTorso(pick('hand'), side))
    const arm = solveLimb(shoulder, handTarget, SIZE.upperArm, SIZE.forearm, inTorso(pick('elbow'), side))
    const foot = pick('foot')
    const knee = pick('knee')
    const leg = solveLimb(hip, [side * foot[0], foot[1], foot[2]], SIZE.thigh, SIZE.shin, [side * knee[0], knee[1], knee[2]])
    const toe = add(leg.end, mul(norm(pick('toe')), 0.13))
    sides[name] = { side, shoulder, elbow: arm.joint, hand: arm.end, elbowBend: arm.bend, hip, knee: leg.joint, ankle: leg.end, kneeBend: leg.bend, toe }
  }
  return { pelvis, mid, neck, head, low, high, ...sides }
}

/** Muscle placement: segment, distance along it, outward and front offsets, and radii [side, along, depth]. */
const PLACEMENT = {
  pecMajor: ['upper', 0.15, 0.078, 0.082, [0.08, 0.058, 0.036]],
  pecMinor: ['upper', 0.205, 0.12, 0.07, [0.032, 0.036, 0.03]],
  abs: ['lower', 0.17, 0.034, 0.082, [0.036, 0.15, 0.03]],
  obliques: ['lower', 0.13, 0.1, 0.045, [0.036, 0.12, 0.048]],
  tva: ['lower', 0.045, 0.05, 0.074, [0.062, 0.045, 0.03]],
  erectors: ['lower', 0.13, 0.036, -0.074, [0.03, 0.16, 0.034]],
  lats: ['upper', 0.015, 0.092, -0.062, [0.07, 0.135, 0.04]],
  rhomboids: ['upper', 0.13, 0.045, -0.09, [0.042, 0.065, 0.022]],
  traps: ['upper', 0.225, 0.058, -0.07, [0.07, 0.062, 0.036]],
  gluteMax: ['lower', -0.015, 0.068, -0.075, [0.072, 0.085, 0.062]],
  gluteMed: ['lower', 0.05, 0.122, -0.035, [0.042, 0.062, 0.05]],
  antDelt: ['upperArm', 0.13, 0.01, 0.036, [0.038, 0.075, 0.034]],
  latDelt: ['upperArm', 0.13, 0.037, 0, [0.034, 0.078, 0.044]],
  postDelt: ['upperArm', 0.13, 0.01, -0.036, [0.038, 0.072, 0.034]],
  biceps: ['upperArm', 0.58, 0, 0.029, [0.033, 0.095, 0.03]],
  brachialis: ['upperArm', 0.76, 0.028, 0.01, [0.022, 0.065, 0.026]],
  triceps: ['upperArm', 0.52, 0, -0.03, [0.037, 0.115, 0.031]],
  forearms: ['forearm', 0.32, 0, 0, [0.043, 0.1, 0.043]],
  quads: ['thigh', 0.52, 0.008, 0.038, [0.062, 0.18, 0.05]],
  hams: ['thigh', 0.54, 0, -0.04, [0.055, 0.17, 0.045]],
  gastroc: ['shin', 0.28, 0, -0.032, [0.047, 0.1, 0.04]],
  soleus: ['shin', 0.56, 0, -0.02, [0.039, 0.1, 0.032]],
}

function segments(j, s) {
  const limb = (from, to, bend, front) => {
    const along = norm(sub(to, from))
    const ant = perp(mul(bend, front), along, j.high.fwd)
    let out = perp(mul(j.high.lat, s.side), along, cross(along, ant))
    out = perp(out, ant, cross(along, ant))
    return { origin: from, along, ant, out, length: len(sub(to, from)) }
  }
  const trunk = (origin, f) => ({ origin, along: f.up, ant: f.fwd, out: mul(f.lat, s.side), length: 1 })
  return {
    lower: trunk(j.pelvis, j.low),
    upper: trunk(j.mid, j.high),
    upperArm: limb(s.shoulder, s.elbow, s.elbowBend, -1),
    forearm: limb(s.elbow, s.hand, s.elbowBend, -1),
    thigh: limb(s.hip, s.knee, s.kneeBend, 1),
    shin: limb(s.knee, s.ankle, s.kneeBend, 1),
  }
}

const roleOf = (exercise) => {
  const roles = {}
  exercise.stabilizers.forEach((m) => (roles[m] = 'stabilizer'))
  exercise.secondary.forEach((m) => (roles[m] = 'secondary'))
  exercise.primary.forEach((m) => (roles[m] = 'primary'))
  return roles
}

function bodyPrimitives(j, roles) {
  const capsules = []
  const blobs = []
  const cap = (a, b, r) => capsules.push({ a, b, r, kind: 'body' })
  const blob = (c, x, y, z, r, kind, muscle) => blobs.push({ c, axes: [x, y, z], r, kind, muscle })

  blob(add(j.pelvis, mul(j.low.up, 0.025)), j.low.lat, j.low.up, j.low.fwd, [0.135, 0.095, 0.09], 'body')
  cap(add(j.pelvis, mul(j.low.up, 0.07)), j.mid, 0.082)
  blob(add(j.mid, mul(j.high.up, 0.13)), j.high.lat, j.high.up, j.high.fwd, [0.152, 0.16, 0.095], 'body')
  cap(j.neck, add(j.neck, mul(j.high.up, 0.08)), 0.038)
  blob(j.head, j.high.lat, j.high.up, j.high.fwd, [0.078, 0.102, 0.088], 'head')

  for (const s of [j.R, j.L]) {
    cap(s.shoulder, add(j.neck, mul(j.high.up, -0.045)), 0.042)
    cap(s.shoulder, s.elbow, 0.043)
    cap(s.elbow, s.hand, 0.033)
    cap(s.hip, s.knee, 0.067)
    cap(s.knee, s.ankle, 0.045)
    cap(s.ankle, s.toe, 0.032)
    blob(s.hand, j.high.lat, j.high.up, j.high.fwd, [0.034, 0.04, 0.034], 'head')

    const seg = segments(j, s)
    for (const [muscle, [name, along, out, ant, r]] of Object.entries(PLACEMENT)) {
      const g = seg[name]
      const distance = name === 'upper' || name === 'lower' ? along : along * g.length
      const c = sum(g.origin, mul(g.along, distance), mul(g.out, out), mul(g.ant, ant))
      const x = perp(g.out, g.along, g.ant)
      blob(c, x, g.along, cross(x, g.along), r, roles[muscle] ?? 'muscle', muscle)
    }
  }
  return { capsules, blobs }
}

function propPrimitives(j, motion, prop) {
  const out = { capsules: [], blobs: [], boxes: motion.props.filter((p) => p.type === 'box') }
  const rod = (a, b, r, kind) => out.capsules.push({ a, b, r, kind })
  const ball = (c, r, kind) => out.blobs.push({ c, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], r: [r, r, r], kind })
  const dumbbell = (c, axis) => {
    const a = add(c, mul(axis, -0.075))
    const b = add(c, mul(axis, 0.075))
    rod(a, b, 0.012, 'metal')
    for (const end of [a, b]) rod(add(end, mul(axis, -0.018)), add(end, mul(axis, 0.018)), 0.048, 'weight')
  }
  const barbell = (c, axis) => {
    rod(add(c, mul(axis, -0.62)), add(c, mul(axis, 0.62)), 0.013, 'metal')
    for (const k of [-0.54, 0.54]) rod(add(c, mul(axis, k - 0.025)), add(c, mul(axis, k + 0.025)), 0.12, 'weight')
  }
  const hands = [j.R.hand, j.L.hand]
  const between = mul(add(...hands), 0.5)
  const lat = j.high.lat
  // Handles lie across the forearm; neutral where the arms hang by the sides.
  const handleAxis = (s) => perp(lat, norm(sub(s.hand, s.elbow)), j.high.fwd)

  if (prop === 'dumbbells') for (const s of [j.R, j.L]) dumbbell(s.hand, handleAxis(s))
  if (prop === 'dumbbellRight') dumbbell(j.R.hand, j.high.up)
  if (prop === 'dumbbellCenter') dumbbell(between, j.high.up)
  if (prop === 'dumbbellHips') dumbbell(add(j.pelvis, mul(j.low.fwd, 0.15)), j.low.lat)
  if (prop === 'dumbbellFeet') dumbbell(mul(add(j.R.ankle, j.L.ankle), 0.5), [1, 0, 0])
  if (prop === 'kettlebell') {
    ball(add(between, [0, -0.1, 0]), 0.085, 'weight')
    rod(add(between, mul(lat, -0.05)), add(between, mul(lat, 0.05)), 0.014, 'metal')
  }
  if (prop === 'barbell') barbell(between, norm(sub(j.L.hand, j.R.hand)))
  if (prop === 'barbellBack') barbell(sum(j.neck, mul(j.high.fwd, -0.11), mul(j.high.up, -0.03)), lat)
  if (prop === 'barbellHips') barbell(add(j.pelvis, mul(j.low.fwd, 0.15)), j.low.lat)
  if (prop === 'pullUpBar') {
    const y = mul(add(...hands), 0.5)
    rod(add(y, [-0.6, 0, 0]), add(y, [0.6, 0, 0]), 0.018, 'metal')
    for (const x of [-0.6, 0.6]) rod([x, y[1], y[2]], [x, 0, y[2]], 0.022, 'frame')
  }
  if ((prop === 'cable' || prop === 'band' || prop === 'machine') && motion.anchor) {
    const kind = prop === 'band' ? 'band' : prop === 'cable' ? 'cable' : 'frame'
    const [ax, ay, az] = motion.anchor
    if (motion.footAnchor) {
      for (const s of [j.R, j.L]) rod(s.ankle, [s.side * 0.12, ay, az], 0.012, kind)
    } else if (motion.barAnchor) {
      rod(add(j.R.hand, mul(lat, -0.14)), add(j.L.hand, mul(lat, 0.14)), 0.016, 'metal')
      rod(between, motion.anchor, 0.008, kind)
    } else {
      for (const s of [j.R, j.L]) {
        const split = motion.splitAnchor || prop === 'machine' || Math.abs(ax) > 0.01
        const target = split ? [prop === 'machine' || motion.splitAnchor ? s.side * Math.abs(ax) : ax, ay, az] : [s.side * 0.04, ay, az]
        rod(s.hand, target, prop === 'machine' ? 0.018 : 0.008, kind)
        if (prop === 'machine') rod(add(s.hand, [0, -0.06, 0]), add(s.hand, [0, 0.06, 0]), 0.022, 'weight')
      }
    }
    ball(motion.anchor, 0.03, 'frame')
  }
  if (prop === 'machine' && motion.footAnchor === undefined && !motion.anchor) {
    rod(j.R.ankle, j.L.ankle, 0.05, 'weight')
  }
  if (prop === 'machine' && motion.track === 'foot' && !motion.anchor) rod(add(j.R.ankle, [-0.06, 0, 0]), add(j.L.ankle, [0.06, 0, 0]), 0.05, 'weight')
  if (prop === 'legPress') {
    const c = add(mul(add(j.R.toe, j.L.toe), 0.25), mul(add(j.R.ankle, j.L.ankle), 0.25))
    out.boxes = [...out.boxes, { at: add(c, [0, 0.02, 0.07]), size: [0.5, 0.36, 0.045], tilt: -40 }]
  }
  if (prop === 'bandLegs') rod(j.R.knee, j.L.knee, 0.015, 'band')
  return out
}

const trackedPoint = (j, track) =>
  ({ hand: j.R.hand, pelvis: add(j.pelvis, [0, 0, 0]), neck: j.neck, foot: j.R.ankle, footL: j.L.ankle })[track]

export const getMotion = (exercise) => MOTIONS[exercise.media.motion] ?? MOTIONS.squat

/** Static data for an exercise: figure primitives at phase t plus the movement arrow path. */
export function buildScene(exercise, t) {
  const motion = getMotion(exercise)
  const joints = solve(interpolate(motion, t))
  const body = bodyPrimitives(joints, roleOf(exercise))
  const props = propPrimitives(joints, motion, exercise.media.prop)
  return { capsules: [...body.capsules, ...props.capsules], blobs: [...body.blobs, ...props.blobs], boxes: props.boxes }
}

/** Path of the tracked joint, offset outward so the arrow does not hide inside the body. */
export function movementPath(exercise, steps = 14) {
  const motion = getMotion(exercise)
  if (!motion.track) return null
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const j = solve(interpolate(motion, i / steps))
    const side = motion.track === 'footL' ? 1 : -1
    return add(trackedPoint(j, motion.track), mul(j.high.lat, side * (motion.track === 'pelvis' || motion.track === 'neck' ? 0.3 : 0.14)))
  })
  return len(sub(points.at(-1), points[0])) > 0.05 ? points : null
}

export const ROLE_COLORS = { primary: '#fb3b5c', secondary: '#ffad1f', stabilizer: '#2fb8f5' }

export const KIND_COLORS = {
  ...ROLE_COLORS,
  body: '#7d889b',
  head: '#97a1b3',
  muscle: '#9aa4b8',
  metal: '#c8ced9',
  weight: '#3b4254',
  frame: '#586074',
  cable: '#d5d9e2',
  band: '#a3e635',
  box: '#2c3345',
}
