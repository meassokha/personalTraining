/** General wellness guidance derived from the profile. Informational only, not medical advice. */
import { ageFrom } from '../lib/utils'

const level = (status, tone) => ({ status, tone })

export const MARKERS = [
  {
    id: 'hba1c', name: 'HbA1c', unit: '%',
    rate: (v) => (v >= 6.5 ? level('Diabetes range', 'bad') : v >= 5.7 ? level('Prediabetes range', 'warn') : level('Normal', 'good')),
    note: 'Resistance training and walking after meals both improve glucose uptake by muscle.',
  },
  {
    id: 'triglycerides', name: 'Triglycerides', unit: 'mg/dL',
    rate: (v) => (v >= 500 ? level('Very high', 'bad') : v >= 200 ? level('High', 'bad') : v >= 150 ? level('Borderline high', 'warn') : level('Normal', 'good')),
    note: 'Usually responds to less sugar, refined starch and alcohol, plus regular activity.',
  },
  {
    id: 'hdl', name: 'HDL', unit: 'mg/dL',
    rate: (v) => (v < 40 ? level('Low', 'warn') : v >= 60 ? level('Protective', 'good') : level('Acceptable', 'good')),
    note: 'Regular aerobic and resistance exercise can raise HDL gradually.',
  },
  {
    id: 'ldl', name: 'LDL', unit: 'mg/dL',
    rate: (v) => (v >= 160 ? level('High', 'bad') : v >= 130 ? level('Borderline high', 'warn') : v >= 100 ? level('Near optimal', 'warn') : level('Optimal', 'good')),
    note: 'Soluble fibre and less saturated fat help.',
  },
]

export function bodyStats(profile) {
  const height = Number(profile.heightCm)
  const weight = Number(profile.weightKg)
  const age = ageFrom(profile.dob)
  if (!height || !weight) return { age, bmi: null }
  const bmi = Math.round((weight / (height / 100) ** 2) * 10) / 10
  const bmiLabel = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy range' : bmi < 30 ? 'Overweight' : 'Obesity range'
  // Mifflin-St Jeor resting energy, then a light activity factor for sedentary days plus lifting.
  const bmr = age == null ? null : 10 * weight + 6.25 * height - 5 * age + (profile.sex === 'female' ? -161 : 5)
  const surplus = ['metabolic', 'hypertrophy', 'strength'].includes(profile.goal) ? 150 : profile.goal === 'fatLoss' ? -350 : 0
  return {
    age,
    bmi,
    bmiLabel,
    calories: bmr ? Math.round((bmr * 1.4 + surplus) / 50) * 50 : null,
    protein: [Math.round(weight * 1.4), Math.round(weight * 1.8)],
  }
}

export function nutritionTips(profile) {
  const stats = bodyStats(profile)
  const m = profile.markers ?? {}
  const tips = []
  if (stats.protein) tips.push(`Protein: about ${stats.protein[0]}–${stats.protein[1]} g a day, spread over 3–4 meals.`)
  if (stats.calories) tips.push(`Energy: roughly ${stats.calories} kcal a day as a starting estimate. Adjust by your weekly weight trend.`)
  tips.push('Fibre: aim for 25–35 g a day from vegetables, beans, whole grains and fruit.')
  if (m.hba1c >= 5.7) tips.push('Blood sugar: favour whole grains over refined starch, and take a 10–15 minute walk after your largest meals.')
  if (m.triglycerides >= 150) tips.push('Triglycerides: cut back on sugary drinks, sweets and alcohol; include oily fish or other omega-3 sources.')
  if (m.hdl && m.hdl < 40) tips.push('HDL: build toward 150 minutes a week of moderate cardio alongside lifting; avoid smoking.')
  if (m.ldl >= 100) tips.push('LDL: replace some saturated fat with olive oil, nuts and fish.')
  tips.push('Evening training: have protein and some slow carbohydrate 1–3 hours before, and protect 7–9 hours of sleep.')
  return tips
}

export const DISCLAIMER =
  'This app gives general fitness information, not medical advice. If you have raised blood sugar, abnormal cholesterol or another condition, discuss your exercise and nutrition plan with a doctor and recheck as advised. Stop and seek care for chest pain, fainting, unusual breathlessness or sharp joint pain.'
