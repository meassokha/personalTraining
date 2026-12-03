export const EQUIPMENT_CATEGORIES = [
  {
    id: 'freeWeights',
    name: 'Free Weights',
    items: [
      { id: 'dumbbells', name: 'Dumbbells' },
      { id: 'barbell', name: 'Barbell' },
      { id: 'ezBar', name: 'EZ Curl Bar' },
      { id: 'plates', name: 'Weight Plates' },
      { id: 'kettlebells', name: 'Kettlebells' },
    ],
  },
  {
    id: 'machines',
    name: 'Machines',
    items: [
      { id: 'chestPressMachine', name: 'Chest Press Machine' },
      { id: 'latPulldownMachine', name: 'Lat Pulldown Machine' },
      { id: 'seatedRowMachine', name: 'Seated Row Machine' },
      { id: 'legPressMachine', name: 'Leg Press Machine' },
      { id: 'legExtensionMachine', name: 'Leg Extension Machine' },
      { id: 'legCurlMachine', name: 'Leg Curl Machine' },
      { id: 'pecDeckMachine', name: 'Pec Deck Machine' },
      { id: 'shoulderPressMachine', name: 'Shoulder Press Machine' },
      { id: 'cableMachine', name: 'Cable Machine' },
      { id: 'smithMachine', name: 'Smith Machine' },
    ],
  },
  {
    id: 'accessories',
    name: 'Bodyweight & Accessories',
    items: [
      { id: 'pullUpBar', name: 'Pull-up Bar' },
      { id: 'resistanceBands', name: 'Resistance Bands' },
      { id: 'pushUpHandles', name: 'Push-up Handles' },
      { id: 'bench', name: 'Exercise Bench' },
      { id: 'adjustableBench', name: 'Adjustable Bench' },
      { id: 'yogaMat', name: 'Yoga Mat' },
      { id: 'squatRack', name: 'Squat / Power Rack' },
    ],
  },
]

export const EQUIPMENT = Object.fromEntries(
  EQUIPMENT_CATEGORIES.flatMap((c) => c.items.map((i) => [i.id, { ...i, category: c.id }])),
)

export const equipmentName = (id) => EQUIPMENT[id]?.name ?? id

export const EQUIPMENT_PRESETS = [
  { id: 'homeBasic', name: 'Home: bodyweight', location: 'home', items: ['yogaMat'] },
  {
    id: 'homeDumbbell',
    name: 'Home: dumbbells & bench',
    location: 'home',
    items: ['dumbbells', 'plates', 'adjustableBench', 'resistanceBands', 'yogaMat'],
  },
  { id: 'fullGym', name: 'Full gym', location: 'gym', items: Object.keys(EQUIPMENT) },
]
