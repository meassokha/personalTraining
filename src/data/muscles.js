/** Anatomical muscle taxonomy. `group` is the training region used for balancing and targeting. */
export const MUSCLE_GROUPS = [
  { id: 'chest', name: 'Chest' },
  { id: 'back', name: 'Back' },
  { id: 'shoulders', name: 'Shoulders' },
  { id: 'arms', name: 'Arms' },
  { id: 'core', name: 'Core' },
  { id: 'legs', name: 'Legs' },
]

const m = (id, name, group, short = name) => [id, { id, name, group, short }]

export const MUSCLES = Object.fromEntries([
  m('pecMajor', 'Pectoralis Major', 'chest', 'Chest'),
  m('pecMinor', 'Pectoralis Minor', 'chest', 'Pec minor'),
  m('lats', 'Latissimus Dorsi', 'back', 'Lats'),
  m('traps', 'Trapezius', 'back', 'Traps'),
  m('rhomboids', 'Rhomboids', 'back'),
  m('erectors', 'Erector Spinae', 'back', 'Lower back'),
  m('antDelt', 'Anterior Deltoid', 'shoulders', 'Front delts'),
  m('latDelt', 'Lateral Deltoid', 'shoulders', 'Side delts'),
  m('postDelt', 'Posterior Deltoid', 'shoulders', 'Rear delts'),
  m('biceps', 'Biceps Brachii', 'arms', 'Biceps'),
  m('brachialis', 'Brachialis', 'arms'),
  m('triceps', 'Triceps Brachii', 'arms', 'Triceps'),
  m('forearms', 'Forearms', 'arms'),
  m('abs', 'Rectus Abdominis', 'core', 'Abs'),
  m('obliques', 'Obliques', 'core'),
  m('tva', 'Transverse Abdominis', 'core', 'Deep core'),
  m('quads', 'Quadriceps', 'legs', 'Quads'),
  m('hams', 'Hamstrings', 'legs'),
  m('gluteMax', 'Gluteus Maximus', 'legs', 'Glutes'),
  m('gluteMed', 'Gluteus Medius', 'legs', 'Glute med'),
  m('gastroc', 'Gastrocnemius', 'legs', 'Calves'),
  m('soleus', 'Soleus', 'legs'),
])

export const musclesIn = (group) => Object.values(MUSCLES).filter((x) => x.group === group).map((x) => x.id)

export const muscleName = (id) => MUSCLES[id]?.name ?? id
export const muscleShort = (id) => MUSCLES[id]?.short ?? id

/** Selectable priority areas for profile and plan generation. */
export const TARGET_AREAS = [
  { id: 'chest', name: 'Chest', muscles: ['pecMajor'] },
  { id: 'back', name: 'Back', muscles: ['lats', 'rhomboids', 'traps'] },
  { id: 'shoulders', name: 'Shoulders', muscles: ['antDelt', 'latDelt', 'postDelt'] },
  { id: 'arms', name: 'Arms', muscles: ['biceps', 'triceps', 'brachialis'] },
  { id: 'core', name: 'Core', muscles: ['abs', 'obliques', 'tva'] },
  { id: 'quads', name: 'Quadriceps', muscles: ['quads'] },
  { id: 'posterior', name: 'Glutes & Hamstrings', muscles: ['gluteMax', 'hams', 'gluteMed'] },
  { id: 'calves', name: 'Calves', muscles: ['gastroc', 'soleus'] },
]
