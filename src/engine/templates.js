/** Day blueprints. Slots are ordered by priority; the first pattern is preferred, later ones are fallbacks. */
const s = (patterns, role, muscle) => ({ patterns: patterns.split(' '), role, muscle })

export const TEMPLATES = {
  fullA: {
    name: 'Full Body A',
    slots: [
      s('squat lunge', 'main'),
      s('horizontalPush inclinePush', 'main'),
      s('horizontalPull', 'main'),
      s('kneeFlexion hipExtension hinge', 'accessory'),
      s('lateralRaise rearDelt', 'accessory'),
      s('coreStability', 'core'),
    ],
    extras: [s('elbowFlexion', 'accessory'), s('calfRaise', 'accessory')],
  },
  fullB: {
    name: 'Full Body B',
    slots: [
      s('hinge hipExtension', 'main'),
      s('verticalPush inclinePush', 'main'),
      s('verticalPull pullover', 'main'),
      s('lunge squat', 'secondary'),
      s('elbowFlexion', 'accessory'),
      s('coreRotation coreStability', 'core'),
    ],
    extras: [s('elbowExtension', 'accessory'), s('rearDelt', 'accessory')],
  },
  fullC: {
    name: 'Full Body C',
    slots: [
      s('lunge squat', 'main'),
      s('inclinePush horizontalPush', 'main'),
      s('horizontalPull verticalPull', 'main'),
      s('hipExtension hinge', 'secondary'),
      s('elbowExtension', 'accessory'),
      s('calfRaise', 'accessory'),
      s('coreStability coreFlexion', 'core'),
    ],
    extras: [s('rearDelt', 'accessory'), s('chestFly', 'accessory')],
  },
  upperA: {
    name: 'Upper Body A',
    slots: [
      s('horizontalPush', 'main'),
      s('horizontalPull', 'main'),
      s('verticalPush', 'secondary'),
      s('verticalPull pullover', 'secondary'),
      s('elbowFlexion', 'accessory'),
      s('elbowExtension', 'accessory'),
    ],
    extras: [s('rearDelt', 'accessory'), s('coreStability', 'core')],
  },
  upperB: {
    name: 'Upper Body B',
    slots: [
      s('inclinePush horizontalPush', 'main'),
      s('verticalPull pullover', 'main'),
      s('horizontalPull', 'secondary'),
      s('lateralRaise', 'accessory'),
      s('elbowExtension', 'accessory'),
      s('elbowFlexion', 'accessory'),
      s('rearDelt', 'accessory'),
    ],
    extras: [s('chestFly', 'accessory'), s('coreRotation', 'core')],
  },
  lowerA: {
    name: 'Lower Body A',
    slots: [
      s('squat lunge', 'main'),
      s('hinge hipExtension', 'main'),
      s('lunge squat', 'secondary'),
      s('kneeFlexion hipExtension', 'accessory'),
      s('calfRaise', 'accessory'),
      s('coreStability', 'core'),
    ],
    extras: [s('kneeExtension hipAbduction', 'accessory'), s('coreRotation', 'core')],
  },
  lowerB: {
    name: 'Lower Body B',
    slots: [
      s('hinge hipExtension', 'main'),
      s('squat lunge', 'main'),
      s('hipExtension hipAbduction', 'secondary'),
      s('kneeFlexion backExtension', 'accessory'),
      s('calfRaise', 'accessory'),
      s('coreRotation coreFlexion', 'core'),
    ],
    extras: [s('kneeExtension', 'accessory'), s('hipAbduction', 'accessory')],
  },
  push: {
    name: 'Push Day',
    slots: [
      s('horizontalPush', 'main'),
      s('verticalPush', 'main'),
      s('inclinePush horizontalPush', 'secondary'),
      s('lateralRaise', 'accessory'),
      s('elbowExtension', 'accessory'),
      s('chestFly', 'accessory'),
    ],
    extras: [s('elbowExtension', 'accessory'), s('coreStability', 'core')],
  },
  pull: {
    name: 'Pull Day',
    slots: [
      s('verticalPull pullover', 'main'),
      s('horizontalPull', 'main'),
      s('horizontalPull pullover', 'secondary'),
      s('rearDelt backExtension', 'accessory'),
      s('elbowFlexion', 'accessory'),
      s('elbowFlexion', 'accessory'),
    ],
    extras: [s('shrug backExtension', 'accessory'), s('coreRotation coreStability', 'core')],
  },
  legs: {
    name: 'Leg Day',
    slots: [
      s('squat lunge', 'main'),
      s('hinge hipExtension', 'main'),
      s('lunge squat', 'secondary'),
      s('kneeFlexion hipExtension', 'accessory'),
      s('calfRaise', 'accessory'),
      s('coreStability coreFlexion', 'core'),
    ],
    extras: [s('kneeExtension', 'accessory'), s('hipAbduction', 'accessory')],
  },
}

export const GROUP_SLOTS = {
  chest: [s('horizontalPush', 'main'), s('inclinePush horizontalPush', 'secondary'), s('chestFly', 'accessory')],
  back: [s('verticalPull pullover', 'main'), s('horizontalPull', 'main'), s('rearDelt', 'accessory')],
  shoulders: [s('verticalPush', 'main'), s('lateralRaise', 'accessory'), s('rearDelt', 'accessory')],
  arms: [s('elbowFlexion', 'accessory'), s('elbowExtension', 'accessory'), s('elbowFlexion', 'accessory')],
  legs: [s('squat lunge', 'main'), s('hinge hipExtension', 'main'), s('kneeFlexion hipExtension', 'accessory'), s('calfRaise', 'accessory')],
  core: [s('coreStability', 'core'), s('coreRotation', 'core'), s('coreFlexion', 'core')],
}

/** Extra slot added to a day when the user prioritises an area. */
export const TARGET_SLOTS = {
  chest: { slot: s('chestFly horizontalPush', 'accessory'), days: ['fullA', 'fullC', 'upperA', 'upperB', 'push'] },
  back: { slot: s('horizontalPull pullover', 'accessory'), days: ['fullB', 'fullC', 'upperA', 'upperB', 'pull'] },
  shoulders: { slot: s('lateralRaise rearDelt', 'accessory'), days: ['fullA', 'fullB', 'upperA', 'upperB', 'push'] },
  arms: { slot: s('elbowFlexion elbowExtension', 'accessory'), days: ['fullA', 'fullC', 'upperA', 'upperB', 'push', 'pull'] },
  core: { slot: s('coreRotation coreFlexion coreStability', 'core'), days: ['fullA', 'fullC', 'upperB', 'lowerA', 'legs'] },
  quads: { slot: s('kneeExtension lunge squat', 'accessory'), days: ['fullA', 'fullC', 'lowerA', 'lowerB', 'legs'] },
  posterior: { slot: s('hipExtension kneeFlexion hipAbduction', 'accessory'), days: ['fullA', 'fullB', 'lowerA', 'lowerB', 'legs'] },
  calves: { slot: s('calfRaise', 'accessory'), days: ['fullA', 'fullB', 'lowerA', 'lowerB', 'legs'] },
}
