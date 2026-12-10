import { DEFAULT_INCREMENTS } from '../engine/progression'
import { EQUIPMENT_PRESETS } from './equipment'

export const DEFAULT_PROFILE = {
  // Blank until entered; the Telegram first name is used in the meantime.
  name: '',
  sex: 'male',
  // Personal details start blank: they are entered in My Profile and stay in the browser.
  dob: '',
  heightCm: null,
  weightKg: null,
  bodyType: '',
  activity: 'Mostly sedentary outside the gym',
  experience: 'beginner',
  preference: 'Resistance training',
  preferredTime: '18:30',
  goal: 'metabolic',
  daysPerWeek: 3,
  weekdays: [0, 2, 4],
  duration: 60,
  split: 'auto',
  targets: [],
  location: 'home',
  equipment: [...EQUIPMENT_PRESETS.find((p) => p.id === 'homeDumbbell').items],
  restrictions: {},
  medicalNotes: '',
  markers: { hba1c: null, triglycerides: null, hdl: null, ldl: null },
}

export const DEFAULT_SETTINGS = {
  theme: 'dark',
  language: 'en',
  sound: true,
  vibrate: true,
  keepAwake: true,
  autoRest: true,
  increments: { ...DEFAULT_INCREMENTS },
}

export const planConfigFrom = (profile) => ({
  goal: profile.goal,
  days: profile.daysPerWeek,
  weekdays: profile.weekdays,
  duration: profile.duration,
  equipment: profile.equipment,
  experience: profile.experience,
  split: profile.split,
  targets: profile.targets,
  customDays: [],
})
