/**
 * Start and end poses for every exercise animation.
 *
 * Units are metres; the figure faces +Z, +Y is up. `side` is +1 for the figure's left, -1 for right.
 *  pelvis        world position
 *  pitch         torso angle in degrees: 0 upright, 90 face down, -90 on the back
 *  curl / twist  extra upper-spine flexion / rotation
 *  roll          rotates the torso about Z (side-lying positions)
 *  hand          [outward, up, forward] from the shoulder in the torso's frame  (handW: world)
 *  elbow         bend direction, torso frame
 *  foot          ankle position [outward, y, z] in world space
 *  knee          bend direction, world
 * Suffix `L` overrides the left side for one-sided movements.
 */
const STAND = {
  pelvis: [0, 0.92, 0], pitch: 0, curl: 0, twist: 0, roll: 0, shrug: 0,
  hand: [0.07, -0.56, 0.02], elbow: [0.2, 0, -1],
  foot: [0.12, 0.07, 0], knee: [0, 0, 1], toe: [0, 0, 1],
}
const pose = (base, patch = {}) => ({ ...base, ...patch })

const SUPINE_BENCH = pose(STAND, { pelvis: [0, 0.56, 0.25], pitch: -90, foot: [0.26, 0.07, 0.72], knee: [0.2, 1, 0] })
const SUPINE_FLOOR = pose(STAND, { pelvis: [0, 0.11, 0.05], pitch: -90, foot: [0.15, 0.07, 0.55], knee: [0, 1, 0] })
const INCLINE = pose(STAND, { pelvis: [0, 0.55, 0.2], pitch: -55, foot: [0.24, 0.07, 0.65], knee: [0.2, 1, 0.3] })
const SEATED = pose(STAND, { pelvis: [0, 0.56, -0.05], pitch: -6, foot: [0.17, 0.07, 0.4], knee: [0, 1, 0.6] })
const BENT = (pitch) => pose(STAND, { pelvis: [0, 0.84, -0.15], pitch, foot: [0.14, 0.07, 0] })
const KNEEL = pose(STAND, { pelvis: [0, 0.5, 0], foot: [0.12, 0.08, -0.43], knee: [0, -0.4, 1], toe: [0, -0.2, -1] })

const flatBench = { type: 'box', at: [0, 0.4, -0.08], size: [0.3, 0.09, 1.15] }
const seat = { type: 'box', at: [0, 0.43, -0.05], size: [0.36, 0.08, 0.34] }
const backPad = { type: 'box', at: [0, 0.82, -0.23], size: [0.34, 0.62, 0.07], tilt: -6 }
const inclinePad = { type: 'box', at: [0, 0.65, -0.12], size: [0.3, 0.08, 0.85], tilt: 35 }

/** `track` picks the joint whose path the direction arrow follows. */
const motion = (start, end, o = {}) => ({ start, end, view: 55, track: 'hand', props: [], ...o })

const pressElbow = [1, -0.5, -0.4]
const machinePress = (base) => motion(
  pose(base, { hand: [0.12, -0.16, 0.14], elbow: [1, -0.2, -0.5] }),
  pose(base, { hand: [0, -0.12, 0.55], elbow: [1, -0.2, -0.5] }),
  { props: [seat, backPad], anchor: [0.45, 1.0, -0.3] },
)
const overhead = (base, o) => motion(
  pose(base, { hand: [0.13, 0.04, 0.1], elbow: [0.7, -1, 0.2] }),
  pose(base, { hand: [-0.04, 0.57, 0.02], elbow: [1, -0.1, 0.1] }),
  o,
)
const legsOnBench = pose(STAND, { pelvis: [0, 0.56, 0], pitch: 90, hand: [0.02, 0.1, 0.45], elbow: [1, 0, 0], knee: [0, -1, 0], toe: [0, -1, 0] })

export const MOTIONS = {
  benchPress: motion(pose(SUPINE_BENCH, { hand: [0.2, -0.07, 0.13], elbow: pressElbow }), pose(SUPINE_BENCH, { hand: [0, -0.02, 0.56], elbow: pressElbow }), { props: [flatBench] }),
  floorPress: motion(pose(SUPINE_FLOOR, { hand: [0.22, -0.08, 0.22], elbow: [1, -0.4, -1] }), pose(SUPINE_FLOOR, { hand: [0, -0.02, 0.56], elbow: [1, -0.4, -1] })),
  squeezePress: motion(pose(SUPINE_BENCH, { hand: [-0.15, -0.12, 0.15], elbow: pressElbow }), pose(SUPINE_BENCH, { hand: [-0.15, -0.04, 0.54], elbow: pressElbow }), { props: [flatBench] }),
  inclinePress: motion(pose(INCLINE, { hand: [0.2, 0.03, 0.13], elbow: [1, -0.6, -0.3] }), pose(INCLINE, { hand: [-0.01, 0.31, 0.46], elbow: [1, -0.6, -0.3] }), { props: [inclinePad] }),
  machineChestPress: machinePress(SEATED),
  standingPress: motion(
    pose(STAND, { hand: [0.14, -0.13, 0.13], elbow: [1, -0.3, -0.5], foot: [0.13, 0.07, -0.18], footL: [0.13, 0.07, 0.2] }),
    pose(STAND, { hand: [-0.03, -0.08, 0.56], elbow: [1, -0.3, -0.5], foot: [0.13, 0.07, -0.18], footL: [0.13, 0.07, 0.2] }),
    { anchor: [0, 1.25, -0.85] },
  ),
  pushUp: motion(
    pose(STAND, { pelvis: [0, 0.41, -0.05], pitch: 69, foot: [0.1, 0.1, -0.85], knee: [0, -1, 0], toe: [0, -1, 0.2], handW: [0.25, 0.04, 0.42], elbow: [0.7, -0.8, 0] }),
    pose(STAND, { pelvis: [0, 0.17, 0.01], pitch: 85, foot: [0.1, 0.1, -0.85], knee: [0, -1, 0], toe: [0, -1, 0.2], handW: [0.25, 0.04, 0.42], elbow: [0.7, -0.8, 0] }),
    { view: 75, track: 'neck' },
  ),
  closePushUp: motion(
    pose(STAND, { pelvis: [0, 0.41, -0.05], pitch: 69, foot: [0.1, 0.1, -0.85], knee: [0, -1, 0], toe: [0, -1, 0.2], handW: [0.12, 0.04, 0.4], elbow: [0.15, -1, 0] }),
    pose(STAND, { pelvis: [0, 0.18, 0.01], pitch: 84, foot: [0.1, 0.1, -0.85], knee: [0, -1, 0], toe: [0, -1, 0.2], handW: [0.12, 0.04, 0.4], elbow: [0.15, -1, 0] }),
    { view: 75, track: 'neck' },
  ),
  kneePushUp: motion(
    pose(STAND, { pelvis: [0, 0.31, -0.09], pitch: 56, foot: [0.1, 0.32, -0.8], knee: [0, -1, 0], toe: [0, -0.3, -1], handW: [0.25, 0.04, 0.34], elbow: [0.7, -0.8, 0] }),
    pose(STAND, { pelvis: [0, 0.13, -0.03], pitch: 82, foot: [0.1, 0.32, -0.76], knee: [0, -1, 0], toe: [0, -0.3, -1], handW: [0.25, 0.04, 0.34], elbow: [0.7, -0.8, 0] }),
    { view: 75, track: 'neck' },
  ),
  declinePushUp: motion(
    pose(STAND, { pelvis: [0, 0.56, -0.05], pitch: 87, foot: [0.1, 0.52, -0.9], knee: [0, -1, 0], toe: [0, -1, 0], handW: [0.27, 0.04, 0.45], elbow: [0.7, -0.8, 0] }),
    pose(STAND, { pelvis: [0, 0.32, -0.05], pitch: 102, foot: [0.1, 0.52, -0.9], knee: [0, -1, 0], toe: [0, -1, 0], handW: [0.27, 0.04, 0.45], elbow: [0.7, -0.8, 0] }),
    { view: 75, track: 'neck', props: [{ type: 'box', at: [0, 0.22, -0.95], size: [0.5, 0.44, 0.3] }] },
  ),
  benchDip: motion(
    pose(STAND, { pelvis: [0, 0.56, 0.12], handW: [0.23, 0.47, -0.07], elbow: [0.1, 0, -1], foot: [0.1, 0.07, 0.86], knee: [0, 1, 0] }),
    pose(STAND, { pelvis: [0, 0.34, 0.13], handW: [0.23, 0.47, -0.07], elbow: [0.1, 0, -1], foot: [0.1, 0.07, 0.86], knee: [0, 1, 0] }),
    { view: 75, track: 'pelvis', props: [{ type: 'box', at: [0, 0.22, -0.22], size: [0.7, 0.44, 0.3] }] },
  ),
  fly: motion(pose(SUPINE_BENCH, { hand: [-0.1, -0.02, 0.54], elbow: [0.3, -0.3, -1] }), pose(SUPINE_BENCH, { hand: [0.5, -0.03, 0.09], elbow: [0.3, -0.3, -1] }), { view: 30, props: [flatBench] }),
  pecDeck: motion(pose(SEATED, { hand: [0.45, -0.06, 0.1], elbow: [0.4, -1, -0.2] }), pose(SEATED, { hand: [-0.13, -0.09, 0.46], elbow: [1, -0.5, -0.2] }), { view: 30, props: [seat, backPad], anchor: [0, 1.5, -0.35] }),
  cableFly: motion(
    pose(STAND, { pitch: 12, hand: [0.48, 0.02, 0.05], elbow: [0.3, -0.6, -1], footL: [0.13, 0.07, 0.2], foot: [0.13, 0.07, -0.18] }),
    pose(STAND, { pitch: 12, hand: [-0.13, -0.22, 0.45], elbow: [1, -0.3, -0.4], footL: [0.13, 0.07, 0.2], foot: [0.13, 0.07, -0.18] }),
    { view: 30, anchor: [0.95, 1.6, -0.3], splitAnchor: true },
  ),
  overheadPress: overhead(STAND, { view: 25, anchor: [0, 0.05, 0] }),
  seatedOverheadPress: overhead(SEATED, { view: 25, props: [seat, backPad], anchor: [0.45, 1.2, -0.3] }),
  pikePushUp: motion(
    pose(STAND, { pelvis: [0, 0.82, -0.12], pitch: 130, foot: [0.1, 0.1, -0.6], knee: [0, 0, 1], handW: [0.22, 0.04, 0.45], elbow: [0.8, 0, -0.5] }),
    pose(STAND, { pelvis: [0, 0.62, -0.05], pitch: 142, foot: [0.1, 0.1, -0.6], knee: [0, 0, 1], handW: [0.22, 0.04, 0.45], elbow: [0.8, 0, -0.5] }),
    { view: 75, track: 'neck' },
  ),
  lateralRaise: motion(pose(STAND, { hand: [0.09, -0.55, 0.05], elbow: [0.4, -0.2, -1] }), pose(STAND, { hand: [0.55, -0.02, 0.1], elbow: [0.1, -0.2, -1] }), { view: 15, anchor: [0, 0.05, 0] }),
  frontRaise: motion(pose(STAND, { hand: [0.02, -0.55, 0.1], elbow: [1, -0.5, -0.3] }), pose(STAND, { hand: [0, 0, 0.56], elbow: [0.5, -1, 0] })),
  rearFly: motion(pose(BENT(68), { hand: [-0.04, -0.21, 0.51], elbow: [1, 0.2, -0.3] }), pose(BENT(68), { hand: [0.52, -0.17, 0.13], elbow: [0.4, 0, -1] }), { view: 35 }),
  facePull: motion(pose(STAND, { hand: [-0.1, 0.08, 0.55], elbow: [1, 0.2, -0.2] }), pose(STAND, { hand: [0.2, 0.15, 0.08], elbow: [1, 0.2, -0.3] }), { view: 60, anchor: [0, 1.52, 0.95] }),
  shrug: motion(pose(STAND), pose(STAND, { shrug: 0.08 }), { view: 15, track: 'neck' }),
  bentRow: motion(pose(BENT(55), { hand: [0.04, -0.31, 0.46], elbow: [0.4, -0.2, -1] }), pose(BENT(55), { hand: [0.09, -0.38, 0.08], elbow: [0.4, -0.2, -1] }), { view: 70 }),
  chestSupportedRow: motion(
    pose(BENT(52), { pelvis: [0, 0.74, -0.22], foot: [0.18, 0.07, -0.55], hand: [0.05, -0.34, 0.44], elbow: [0.4, -0.2, -1] }),
    pose(BENT(52), { pelvis: [0, 0.74, -0.22], foot: [0.18, 0.07, -0.55], hand: [0.1, -0.38, 0.08], elbow: [0.4, -0.2, -1] }),
    { view: 70, props: [{ type: 'box', at: [0, 0.82, -0.01], size: [0.22, 0.65, 0.08], tilt: 52 }] },
  ),
  oneArmRow: motion(
    pose(BENT(80), { pelvis: [0, 0.86, -0.22], hand: [0.03, -0.1, 0.55], elbow: [0.3, -0.2, -1], handLW: [0.19, 0.47, 0.3], elbowL: [0.3, 0, -1], foot: [0.24, 0.07, -0.2], footL: [0.15, 0.5, -0.74], kneeL: [0, -1, 0.3] }),
    pose(BENT(80), { pelvis: [0, 0.86, -0.22], hand: [0.05, -0.34, 0.08], elbow: [0.3, -0.2, -1], handLW: [0.19, 0.47, 0.3], elbowL: [0.3, 0, -1], foot: [0.24, 0.07, -0.2], footL: [0.15, 0.5, -0.74], kneeL: [0, -1, 0.3] }),
    { view: -65, props: [{ type: 'box', at: [0.17, 0.4, -0.08], size: [0.28, 0.09, 1.1] }] },
  ),
  seatedRow: motion(
    pose(STAND, { pelvis: [0, 0.5, -0.3], pitch: 6, foot: [0.12, 0.3, 0.46], knee: [0, 1, 0], toe: [0, 1, 0.2], hand: [-0.07, -0.2, 0.53], elbow: [0.3, -0.3, -1] }),
    pose(STAND, { pelvis: [0, 0.5, -0.3], pitch: -3, foot: [0.12, 0.3, 0.46], knee: [0, 1, 0], toe: [0, 1, 0.2], hand: [0.05, -0.32, 0.07], elbow: [0.3, -0.3, -1] }),
    { view: 75, props: [{ type: 'box', at: [0, 0.35, -0.3], size: [0.34, 0.09, 0.4] }], anchor: [0, 0.75, 0.95] },
  ),
  latPulldown: motion(pose(SEATED, { hand: [0.16, 0.53, 0.1], elbow: [1, -0.2, -0.2] }), pose(SEATED, { pitch: -12, hand: [0.2, -0.02, 0.15], elbow: [0.6, -1, -0.3] }), { view: 150, props: [seat], anchor: [0, 2.1, 0.15], barAnchor: true }),
  kneelingPulldown: motion(pose(KNEEL, { hand: [0.1, 0.48, 0.28], elbow: [1, -0.2, -0.2] }), pose(KNEEL, { hand: [0.17, -0.06, 0.12], elbow: [0.6, -1, -0.3] }), { view: 70, anchor: [0, 2.05, 0.7] }),
  pullUp: motion(
    pose(STAND, { pelvis: [0, 1.04, 0], handW: [0.34, 2.07, 0], elbow: [1, -0.3, 0], foot: [0.1, 0.28, -0.26] }),
    pose(STAND, { pelvis: [0, 1.46, -0.04], handW: [0.34, 2.07, 0], elbow: [1, -0.6, 0], foot: [0.1, 0.7, -0.3] }),
    { view: 150, track: 'neck' },
  ),
  pullover: motion(pose(SUPINE_BENCH, { hand: [-0.13, 0, 0.55], elbow: [0.5, 0.2, 1] }), pose(SUPINE_BENCH, { hand: [-0.13, 0.52, 0.08], elbow: [0.5, 0.2, 1] }), { view: 80, props: [flatBench] }),
  straightArmPulldown: motion(pose(BENT(22), { pelvis: [0, 0.9, -0.1], hand: [0.03, 0.2, 0.52], elbow: [1, 0, 0] }), pose(BENT(22), { pelvis: [0, 0.9, -0.1], hand: [0.05, -0.53, 0.12], elbow: [1, 0, 0] }), { view: 75, anchor: [0, 2.05, 0.9] }),
  curl: motion(pose(STAND, { hand: [0.07, -0.56, 0.05], elbow: [0.15, -0.2, -1] }), pose(STAND, { hand: [0.06, -0.09, 0.21], elbow: [0.15, -0.6, -1] }), { anchor: [0, 0.1, 0.45] }),
  pushdown: motion(pose(STAND, { hand: [-0.06, -0.19, 0.26], elbow: [0.15, -0.2, -1] }), pose(STAND, { hand: [-0.03, -0.56, 0.07], elbow: [0.15, 0, -1] }), { view: 75, anchor: [0, 2.05, 0.5] }),
  overheadExtension: motion(pose(STAND, { hand: [-0.15, 0.56, 0.02], elbow: [0.4, 0.5, 1] }), pose(STAND, { hand: [-0.15, 0.17, -0.2], elbow: [0.4, 0.5, 1] }), { view: 75 }),
  skullCrusher: motion(pose(SUPINE_BENCH, { hand: [-0.04, 0.05, 0.56], elbow: [0.15, 0.5, 1] }), pose(SUPINE_BENCH, { hand: [-0.04, 0.36, 0.2], elbow: [0.15, 0.5, 1] }), { view: 80, props: [flatBench] }),
  kickback: motion(pose(BENT(68), { hand: [0.04, -0.33, 0.28], elbow: [0.2, -0.1, -1] }), pose(BENT(68), { hand: [0.04, -0.56, -0.07], elbow: [0.2, 0, -1] }), { view: 80 }),
  wristCurl: motion(pose(SEATED, { pitch: 24, hand: [-0.02, -0.42, 0.3], elbow: [0.4, 0, -1] }), pose(SEATED, { pitch: 24, hand: [-0.02, -0.36, 0.34], elbow: [0.4, 0, -1] }), { props: [seat] }),
  squat: motion(pose(STAND, { hand: [0.05, -0.54, 0.12], foot: [0.17, 0.07, 0] }), pose(STAND, { pelvis: [0, 0.5, -0.25], pitch: 40, hand: [-0.03, 0.3, 0.46], elbow: [1, -1, 0], foot: [0.17, 0.07, 0], knee: [0.3, 0, 1] }), { view: 65, track: 'pelvis' }),
  gobletSquat: motion(
    pose(STAND, { hand: [-0.14, -0.23, 0.22], elbow: [0.4, -1, 0], foot: [0.18, 0.07, 0] }),
    pose(STAND, { pelvis: [0, 0.48, -0.22], pitch: 24, hand: [-0.14, -0.23, 0.22], elbow: [0.4, -1, 0], foot: [0.18, 0.07, 0], knee: [0.35, 0, 1] }),
    { view: 55, track: 'pelvis' },
  ),
  backSquat: motion(
    pose(STAND, { hand: [0.16, 0.03, -0.1], elbow: [0.4, -1, -0.3], foot: [0.18, 0.07, 0] }),
    pose(STAND, { pelvis: [0, 0.5, -0.26], pitch: 40, hand: [0.16, 0.03, -0.1], elbow: [0.4, -1, -0.3], foot: [0.18, 0.07, 0], knee: [0.3, 0, 1] }),
    { view: 65, track: 'pelvis' },
  ),
  legPress: motion(
    pose(STAND, { pelvis: [0, 0.45, -0.35], pitch: -45, hand: [0.07, -0.52, 0.12], foot: [0.14, 0.95, 0.32], knee: [0, 1, -0.6], toe: [0, 1, -0.3] }),
    pose(STAND, { pelvis: [0, 0.45, -0.35], pitch: -45, hand: [0.07, -0.52, 0.12], foot: [0.14, 0.75, 0.06], knee: [0, 1, -0.6], toe: [0, 1, -0.3] }),
    { view: 80, track: 'foot', props: [{ type: 'box', at: [0, 0.57, -0.63], size: [0.34, 0.75, 0.08], tilt: -45 }] },
  ),
  legPressCalf: motion(
    pose(STAND, { pelvis: [0, 0.45, -0.35], pitch: -45, hand: [0.07, -0.52, 0.12], foot: [0.14, 0.95, 0.31], knee: [0, 1, -0.6], toe: [0, 1, -0.4] }),
    pose(STAND, { pelvis: [0, 0.45, -0.35], pitch: -45, hand: [0.07, -0.52, 0.12], foot: [0.14, 0.96, 0.33], knee: [0, 1, -0.6], toe: [0, 0.3, 1] }),
    { view: 80, track: 'foot', props: [{ type: 'box', at: [0, 0.57, -0.63], size: [0.34, 0.75, 0.08], tilt: -45 }] },
  ),
  splitSquat: motion(
    pose(STAND, { pelvis: [0, 0.83, -0.05], foot: [0.12, 0.07, 0.34], footL: [0.12, 0.13, -0.43], kneeL: [0, -0.4, 1] }),
    pose(STAND, { pelvis: [0, 0.52, -0.07], pitch: 10, foot: [0.12, 0.07, 0.34], footL: [0.12, 0.13, -0.43], kneeL: [0, -0.8, 1] }),
    { view: 70, track: 'pelvis' },
  ),
  stepUp: motion(
    pose(STAND, { pelvis: [0, 0.84, -0.03], pitch: 16, foot: [0.12, 0.52, 0.3], footL: [0.12, 0.07, -0.12] }),
    pose(STAND, { pelvis: [0, 1.36, 0.27], pitch: 0, foot: [0.12, 0.52, 0.3], footL: [0.12, 0.52, 0.24] }),
    { view: 70, track: 'pelvis', props: [{ type: 'box', at: [0, 0.22, 0.38], size: [0.7, 0.44, 0.32] }] },
  ),
  rdl: motion(pose(STAND, { hand: [0.01, -0.56, 0.09], elbow: [1, 0, -0.3] }), pose(STAND, { pelvis: [0, 0.84, -0.24], pitch: 74, hand: [0.01, -0.17, 0.53], elbow: [1, 0, -0.3] }), { view: 75, track: 'neck' }),
  deadlift: motion(pose(STAND, { pelvis: [0, 0.55, -0.28], pitch: 55, hand: [0.03, -0.33, 0.46], elbow: [1, 0, -0.3], knee: [0.2, 0, 1] }), pose(STAND, { hand: [0.03, -0.56, 0.09], elbow: [1, 0, -0.3] }), { view: 70 }),
  kbSwing: motion(
    pose(STAND, { pelvis: [0, 0.78, -0.22], pitch: 62, hand: [-0.14, -0.5, 0.2], elbow: [1, 0, -0.3], foot: [0.2, 0.07, 0] }),
    pose(STAND, { hand: [-0.14, -0.04, 0.54], elbow: [1, -0.5, 0], foot: [0.2, 0.07, 0] }),
    { view: 75 },
  ),
  hipThrust: motion(
    pose(STAND, { pelvis: [0, 0.2, 0.05], pitch: -55, handW: [0.2, 0.3, 0.06], elbow: [1, 0, -0.3], foot: [0.18, 0.07, 0.56], knee: [0, 1, 0] }),
    pose(STAND, { pelvis: [0, 0.49, 0.1], pitch: -90, handW: [0.2, 0.58, 0.1], elbow: [1, 0, -0.3], foot: [0.18, 0.07, 0.56], knee: [0, 1, 0] }),
    { view: 75, track: 'pelvis', props: [{ type: 'box', at: [0, 0.2, -0.45], size: [0.9, 0.4, 0.26] }] },
  ),
  gluteBridge: motion(
    pose(SUPINE_FLOOR, { handW: [0.3, 0.05, 0.02], elbow: [1, 0, -0.3] }),
    pose(SUPINE_FLOOR, { pelvis: [0, 0.34, 0.06], pitch: -120, handW: [0.3, 0.05, 0.02], elbow: [1, 0, -0.3] }),
    { view: 75, track: 'pelvis' },
  ),
  slidingCurl: motion(
    pose(SUPINE_FLOOR, { pelvis: [0, 0.2, 0], pitch: -105, handW: [0.3, 0.05, -0.1], elbow: [1, 0, -0.3], foot: [0.13, 0.06, 0.83] }),
    pose(SUPINE_FLOOR, { pelvis: [0, 0.34, 0], pitch: -120, handW: [0.3, 0.05, -0.1], elbow: [1, 0, -0.3], foot: [0.13, 0.06, 0.4] }),
    { view: 75, track: 'foot' },
  ),
  birdDog: motion(
    pose(STAND, { pelvis: [0, 0.5, -0.25], pitch: 90, hand: [0, 0.02, 0.5], elbow: [1, 0, 0], handLW: [0.19, 0.04, 0.2], elbowL: [1, 0, 0], foot: [0.1, 0.09, -0.68], knee: [0, -1, 0.4], toe: [0, 0, -1] }),
    pose(STAND, { pelvis: [0, 0.5, -0.25], pitch: 90, hand: [0, 0.56, 0], elbow: [1, 0, 0], handLW: [0.19, 0.04, 0.2], elbowL: [1, 0, 0], foot: [0.1, 0.09, -0.68], knee: [0, -1, 0.4], toe: [0, 0, -1], footL: [0.1, 0.52, -1.11], kneeL: [0, -1, 0] }),
    { view: 75 },
  ),
  superman: motion(
    pose(STAND, { pelvis: [0, 0.11, 0], pitch: 90, hand: [0, 0.56, 0.02], elbow: [1, 0, 0], foot: [0.11, 0.08, -0.86], knee: [0, -1, 0], toe: [0, 0, -1] }),
    pose(STAND, { pelvis: [0, 0.11, 0], pitch: 90, curl: -24, hand: [0, 0.56, 0.02], elbow: [1, 0, 0], foot: [0.11, 0.27, -0.84], knee: [0, -1, 0], toe: [0, 0.2, -1] }),
    { view: 75 },
  ),
  legExtension: motion(
    pose(STAND, { pelvis: [0, 0.62, -0.05], pitch: -10, hand: [0.08, -0.52, 0.1], foot: [0.13, 0.2, 0.38], knee: [0, 1, 0.5] }),
    pose(STAND, { pelvis: [0, 0.62, -0.05], pitch: -10, hand: [0.08, -0.52, 0.1], foot: [0.13, 0.6, 0.79], knee: [0, 1, 0], toe: [0, 1, 0.3] }),
    { view: 75, track: 'foot', props: [{ type: 'box', at: [0, 0.49, 0.03], size: [0.36, 0.08, 0.4] }, { type: 'box', at: [0, 0.88, -0.24], size: [0.34, 0.6, 0.07], tilt: -10 }] },
  ),
  legCurl: motion(
    pose(legsOnBench, { foot: [0.11, 0.54, -0.85] }),
    pose(legsOnBench, { foot: [0.12, 0.96, -0.45] }),
    { view: 75, track: 'foot', props: [{ type: 'box', at: [0, 0.41, 0.05], size: [0.32, 0.09, 1.0] }], anchor: [0, 0.5, -1.2], footAnchor: true },
  ),
  calfRaise: motion(pose(STAND), pose(STAND, { pelvis: [0, 1.01, 0.03], foot: [0.12, 0.16, 0.02], toe: [0, -0.75, 0.65] }), { view: 75, track: 'pelvis' }),
  sideLegRaise: motion(
    pose(STAND, { pelvis: [0, 0.18, 0], roll: 90, hand: [-0.1, 0.45, 0.05], elbow: [1, 0, 0], handL: [-0.05, -0.4, 0.2], elbowL: [1, 0, -0.5], foot: [-0.85, 0.08, 0], footL: [0.85, 0.27, -0.03], knee: [0, 0, 1], toe: [0, 0, 1] }),
    pose(STAND, { pelvis: [0, 0.18, 0], roll: 90, hand: [-0.1, 0.45, 0.05], elbow: [1, 0, 0], handL: [-0.05, -0.4, 0.2], elbowL: [1, 0, -0.5], foot: [-0.85, 0.08, 0], footL: [0.72, 0.72, -0.05], knee: [0, 0, 1], toe: [0, 0, 1] }),
    { view: 165, track: 'footL' },
  ),
  lateralWalk: motion(
    pose(STAND, { pelvis: [0, 0.78, -0.08], pitch: 18, hand: [-0.12, -0.22, 0.24], elbow: [0.6, -1, 0], foot: [0.14, 0.07, 0] }),
    pose(STAND, { pelvis: [0.11, 0.77, -0.08], pitch: 18, hand: [-0.12, -0.22, 0.24], elbow: [0.6, -1, 0], foot: [0.14, 0.07, 0], footL: [0.38, 0.07, 0] }),
    { view: 160, track: 'footL' },
  ),
  plank: motion(
    pose(STAND, { pelvis: [0, 0.27, -0.05], pitch: 82, handW: [0.17, 0.05, 0.7], elbow: [0.2, -1, -0.2], foot: [0.11, 0.1, -0.89], knee: [0, -1, 0], toe: [0, -1, 0] }),
    pose(STAND, { pelvis: [0, 0.29, -0.05], pitch: 83, handW: [0.17, 0.05, 0.7], elbow: [0.2, -1, -0.2], foot: [0.11, 0.1, -0.89], knee: [0, -1, 0], toe: [0, -1, 0] }),
    { view: 75, track: null },
  ),
  sidePlank: motion(
    pose(STAND, { pelvis: [0, 0.15, 0], roll: 83, handW: [0.43, 0.05, 0.28], elbow: [1, 0, 0], handL: [0.02, -0.52, 0.05], elbowL: [1, 0, -0.5], foot: [-0.84, 0.07, 0], footL: [0.84, 0.14, 0] }),
    pose(STAND, { pelvis: [0, 0.27, 0], roll: 75, handW: [0.43, 0.05, 0.28], elbow: [1, 0, 0], handL: [0.02, -0.52, 0.05], elbowL: [1, 0, -0.5], foot: [-0.84, 0.07, 0], footL: [0.84, 0.14, 0] }),
    { view: 10, track: 'pelvis' },
  ),
  deadBug: motion(
    pose(SUPINE_FLOOR, { hand: [0, 0, 0.56], elbow: [1, 0, 0], foot: [0.12, 0.54, 0.48], knee: [0, 1, -0.5], toe: [0, 1, 0.3] }),
    pose(SUPINE_FLOOR, { hand: [0, 0.55, 0.08], elbow: [1, 0, 0], handL: [0, 0, 0.56], foot: [0.12, 0.54, 0.48], knee: [0, 1, -0.5], toe: [0, 1, 0.3], footL: [0.12, 0.2, 0.89] }),
    { view: 70 },
  ),
  crunch: motion(
    pose(SUPINE_FLOOR, { hand: [-0.03, 0.17, 0.09], elbow: [1, -0.2, 0.4] }),
    pose(SUPINE_FLOOR, { curl: 40, hand: [-0.03, 0.17, 0.09], elbow: [1, -0.2, 0.4] }),
    { view: 75, track: 'neck' },
  ),
  cableCrunch: motion(
    pose(KNEEL, { pitch: 10, hand: [-0.09, 0.15, 0.13], elbow: [0.5, -1, 0.4] }),
    pose(KNEEL, { pitch: 28, curl: 55, hand: [-0.09, 0.15, 0.13], elbow: [0.5, -1, 0.4] }),
    { view: 75, track: 'neck', anchor: [0, 2.0, 0.55] },
  ),
  legRaise: motion(
    pose(SUPINE_FLOOR, { handW: [0.28, 0.05, 0.12], elbow: [1, 0, -0.3], foot: [0.11, 0.11, 0.9], knee: [0, 1, 0] }),
    pose(SUPINE_FLOOR, { handW: [0.28, 0.05, 0.12], elbow: [1, 0, -0.3], foot: [0.11, 0.93, 0.19], knee: [0, 1, 0.5], toe: [0, 1, -0.5] }),
    { view: 75, track: 'foot' },
  ),
  pallof: motion(
    pose(STAND, { pelvis: [0, 0.86, -0.03], hand: [-0.17, -0.2, 0.17], elbow: [1, -0.8, 0], foot: [0.19, 0.07, 0] }),
    pose(STAND, { pelvis: [0, 0.86, -0.03], hand: [-0.17, -0.13, 0.54], elbow: [1, -0.8, 0], foot: [0.19, 0.07, 0] }),
    { view: 35, anchor: [-1.05, 1.22, 0.15] },
  ),
  russianTwist: motion(
    pose(SUPINE_FLOOR, { pelvis: [0, 0.12, 0], pitch: -35, twist: -45, hand: [-0.16, -0.28, 0.3], elbow: [1, -0.5, 0] }),
    pose(SUPINE_FLOOR, { pelvis: [0, 0.12, 0], pitch: -35, twist: 45, hand: [-0.16, -0.28, 0.3], elbow: [1, -0.5, 0] }),
    { view: 30 },
  ),
  carry: motion(
    pose(STAND, { foot: [0.11, 0.07, 0.22], footL: [0.11, 0.1, -0.22], pelvis: [0, 0.89, 0] }),
    pose(STAND, { foot: [0.11, 0.1, -0.22], footL: [0.11, 0.07, 0.22], pelvis: [0, 0.89, 0] }),
    { view: 60, track: null },
  ),
}
