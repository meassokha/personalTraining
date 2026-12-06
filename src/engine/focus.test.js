import { describe, expect, it } from 'vitest'
import { getExercise } from '../data/exercises'
import { translate } from '../i18n/i18n'
import { currentFocus, FOCUS_AREAS, focusBlueprint } from './focus'
import { focusDay, generatePlan, regenerateDay } from './planGenerator'
import { DEFAULT_PROFILE, planConfigFrom } from '../data/defaultProfile'
import { EQUIPMENT_PRESETS } from '../data/equipment'

const gym = EQUIPMENT_PRESETS.find((p) => p.id === 'fullGym').items
const plan = generatePlan({ ...planConfigFrom({ ...DEFAULT_PROFILE, equipment: gym, daysPerWeek: 3, weekdays: [0, 2, 4], split: 'ppl', experience: 'intermediate' }), days: 3, split: 'ppl', equipment: gym }, { seed: 3 })
const options = { equipment: gym, restrictions: {}, seed: 11 }
const primaries = (day) => new Set(day.items.flatMap((i) => getExercise(i.exerciseId).primary))

describe('muscle focus for a day', () => {
  it('reads the current focus of a generated push day', () => {
    const push = plan.days.find((d) => d.template === 'push')
    expect(currentFocus(push.items).length).toBeGreaterThan(0)
  })

  it('rebuilds a day around the chosen muscles and keeps other days untouched', () => {
    const push = plan.days.find((d) => d.template === 'push')
    const before = JSON.stringify(plan.days.filter((d) => d.id !== push.id))
    const next = focusDay(plan, push.id, ['back', 'biceps'], options)
    expect(next.focus).toEqual(['back', 'biceps'])
    expect(next.name).toBe('Back & Biceps')
    expect(next.items.length).toBeGreaterThan(3)
    expect(primaries(next).has('lats')).toBe(true)
    expect(primaries(next).has('biceps')).toBe(true)
    expect(primaries(next).has('pecMajor')).toBe(false)
    expect(JSON.stringify(plan.days.filter((d) => d.id !== push.id))).toBe(before)
  })

  it('offers different exercises with another seed', () => {
    const day = plan.days[0]
    const a = focusDay(plan, day.id, ['chest', 'triceps'], { ...options, seed: 1 }).items.map((i) => i.exerciseId)
    const b = focusDay(plan, day.id, ['chest', 'triceps'], { ...options, seed: 99999 }).items.map((i) => i.exerciseId)
    expect(a.length).toBeGreaterThan(2)
    expect(a.join()).not.toBe(b.join())
  })

  it('keeps the focus when the day is regenerated', () => {
    const focused = focusDay(plan, plan.days[0].id, ['quads'], options)
    const edited = { ...plan, days: plan.days.map((d) => (d.id === focused.id ? { ...focused, name: 'My legs' } : d)) }
    const again = regenerateDay(edited, focused.id, options)
    expect(again.name).toBe('My legs')
    expect(again.focus).toEqual(['quads'])
    expect(primaries(again).has('quads')).toBe(true)
  })

  it('builds a usable blueprint for every area', () => {
    FOCUS_AREAS.forEach((a) => expect(focusBlueprint([a.id]).slots.length).toBeGreaterThan(0))
  })
})

describe('translation', () => {
  it('translates known text and falls back to English', () => {
    expect(translate('zh', 'My Profile')).toBe('我的资料')
    expect(translate('km', 'Save')).toBe('រក្សាទុក')
    expect(translate('zh', 'Something new')).toBe('Something new')
    expect(translate('en', 'Save')).toBe('Save')
  })
  it('fills placeholders and handles sentences with numbers', () => {
    expect(translate('zh', 'Free trial: {n} days left', { n: 3 })).toBe('免费试用：还剩 3 天')
    expect(translate('zh', 'Protein: about 100–130 g a day, spread over 3–4 meals.')).toContain('100–130')
    expect(translate('km', '10 min brisk walk or easy cycling to support blood sugar and triglycerides.')).toContain('១០ នាទី')
  })
  it('translates engine messages and exercise names', () => {
    expect(translate('zh', 'Barbell Bench Press')).toBe('杠铃卧推')
    expect(translate('zh', 'Increase to 62.5 kg')).toBe('增加到 62.5 公斤')
    expect(translate('zh', 'Same movement pattern (horizontal press).')).toBe('相同的动作模式（水平推举）。')
    expect(translate('km', 'Works with your equipment: Dumbbells / Barbell.')).toContain('រនាំងទម្ងន់')
    expect(translate('zh', 'Recovery: Chest, Triceps trained hard on both Monday and Tuesday.')).toContain('胸部')
    expect(translate('zh', 'Volume: above 20 weekly sets for Chest (22), Back (21).')).toContain('胸部（22）')
  })
})
