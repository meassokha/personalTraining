import { useT } from '../i18n/i18n'
import { cx } from '../lib/utils'
import { MUSCLES, muscleName } from '../data/muscles'
import { ROLE_COLORS } from './skeleton'

/* Anatomical front and back maps on a 200 x 400 canvas. Paired muscles are drawn once and mirrored. */
const FRONT = {
  traps: 'M88 62 L74 72 L88 74 Z',
  antDelt: 'M66 76 C55 77 50 88 51 100 L62 96 L72 80 Z',
  latDelt: 'M52 80 C45 86 43 98 45 108 L52 101 C50 93 52 86 56 79 Z',
  pecMajor: 'M99 80 L74 80 C66 88 63 98 65 106 C73 117 90 118 99 110 Z',
  pecMinor: 'M74 84 L86 90 L72 100 Z',
  biceps: 'M52 103 C46 114 45 132 49 142 C57 138 62 124 62 100 Z',
  brachialis: 'M46 122 C43 132 43 141 46 148 L50 143 C47 136 46 129 46 122 Z',
  triceps: 'M63 104 C64 116 62 128 58 136 L64 126 Z',
  forearms: 'M43 150 C36 166 33 184 33 200 L41 201 C48 186 54 170 55 148 C51 144 46 145 43 150 Z',
  abs: 'M99 115 L86 116 C83 135 84 162 90 188 L99 192 Z',
  obliques: 'M72 114 L84 117 C81 138 82 160 87 182 L74 172 C76 152 76 134 72 114 Z',
  tva: 'M89 176 L99 178 L99 196 L82 184 Z',
  gluteMed: 'M73 175 C69 182 68 190 69 196 L77 186 Z',
  quads: 'M72 192 C64 214 64 250 74 284 L90 284 C96 258 98 226 95 206 Z',
  gastroc: 'M72 305 C68 318 69 336 74 346 L77 320 Z M91 305 C94 318 92 332 87 340 L86 318 Z',
  soleus: 'M76 346 L78 368 L84 368 L88 342 L82 334 Z',
}
const BACK = {
  traps: 'M99 56 L89 64 L70 78 L86 86 L99 128 Z',
  postDelt: 'M68 79 C55 79 50 89 51 101 L64 94 L76 83 Z',
  latDelt: 'M52 80 C45 86 43 98 45 108 L52 101 C50 93 52 86 56 79 Z',
  rhomboids: 'M87 90 L97 120 L80 112 L78 94 Z',
  lats: 'M72 98 C66 112 70 140 90 166 L97 150 L96 126 L79 115 Z',
  erectors: 'M99 132 L91 160 L91 188 L99 192 Z',
  obliques: 'M74 144 C72 156 73 166 76 174 L86 168 Z',
  triceps: 'M52 102 C45 114 45 132 50 142 C60 136 64 122 63 99 Z',
  forearms: 'M43 150 C36 166 33 184 33 200 L41 201 C48 186 54 170 55 148 C51 144 46 145 43 150 Z',
  gluteMed: 'M76 175 C70 180 68 189 70 196 L92 184 L90 176 Z',
  gluteMax: 'M72 195 C68 208 72 224 86 226 C95 224 99 214 99 204 L96 188 Z',
  hams: 'M72 229 C68 246 69 266 76 284 L90 284 C95 264 97 244 96 229 C88 233 80 233 72 229 Z',
  gastroc: 'M73 296 C66 310 68 330 78 336 C86 338 93 328 92 310 C90 300 84 294 73 296 Z',
  soleus: 'M74 336 L78 366 L84 366 L88 336 L82 342 Z',
}

const SILHOUETTE =
  'M100 8 C86 8 82 20 83 32 C84 42 88 48 90 50 L89 62 L66 74 C50 78 44 90 43 108 L42 146 C35 164 31 186 31 204 C28 212 30 224 36 224 C42 222 43 210 42 202 C50 186 56 168 57 148 L65 120 L72 144 C74 160 74 168 72 178 C64 200 62 232 70 268 L72 290 C65 310 68 334 76 352 L77 374 C70 382 70 390 78 390 L90 388 L88 370 C94 342 96 322 92 300 L93 286 L100 214 L107 286 L108 300 C104 322 106 342 112 370 L110 388 L122 390 C130 390 130 382 123 374 L124 352 C132 334 135 310 128 290 L130 268 C138 232 136 200 128 178 C126 168 126 160 128 144 L135 120 L143 148 C144 168 150 186 158 202 C157 210 158 222 164 224 C170 224 172 212 169 204 C169 186 165 164 158 146 L157 108 C156 90 150 78 134 74 L111 62 L110 50 C112 48 116 42 117 32 C118 20 114 8 100 8 Z'

function Side({ label, paths, roles }) {
  const t = useT()
  return (
    <figure className="flex-1">
      <svg viewBox="0 0 200 400" className="mx-auto h-72 w-full max-w-44" role="img" aria-label={`${t(label)} ${t('muscle map')}`}>
        <path d={SILHOUETTE} className="fill-raised stroke-line" strokeWidth="1.5" />
        {Object.entries(paths).map(([id, d]) => {
          const role = roles[id]
          const props = {
            d,
            fill: role ? ROLE_COLORS[role] : 'var(--muscle-idle)',
            opacity: role ? 1 : 0.55,
            stroke: 'var(--surface)',
            strokeWidth: 0.8,
          }
          return (
            <g key={id}>
              <title>{`${t(muscleName(id))}${role ? ` (${t(ROLE_NAMES[role])})` : ''}`}</title>
              <path {...props} />
              <path {...props} transform="matrix(-1 0 0 1 200 0)" />
            </g>
          )
        })}
      </svg>
      <figcaption className="text-center text-xs text-muted">{t(label)}</figcaption>
    </figure>
  )
}

const ROLE_NAMES = { primary: 'Primary', secondary: 'Secondary', stabilizer: 'Stabilising' }

const LOWER = ['quads', 'hams', 'gluteMax', 'gluteMed', 'gastroc', 'soleus']
const FROM_BEHIND = ['lats', 'traps', 'rhomboids', 'erectors', 'postDelt', 'gluteMax', 'hams', 'gastroc', 'soleus']

/** A thumbnail of the body with the given muscles lit, seen from the side that shows them. */
export function MuscleIcon({ muscles, className = 'h-16' }) {
  const behind = muscles.filter((m) => FROM_BEHIND.includes(m)).length > muscles.length / 2
  const lower = muscles.every((m) => LOWER.includes(m))
  return (
    <svg viewBox={lower ? '40 165 120 225' : '25 0 150 215'} className={cx('w-auto rounded-lg bg-stage', className)} aria-hidden="true">
      <path d={SILHOUETTE} fill="#2f3850" />
      {Object.entries(behind ? BACK : FRONT).map(([id, d]) => {
        const on = muscles.includes(id)
        const props = { d, fill: on ? ROLE_COLORS.primary : '#55607a', opacity: on ? 1 : 0.5 }
        return (
          <g key={id}>
            <path {...props} />
            <path {...props} transform="matrix(-1 0 0 1 200 0)" />
          </g>
        )
      })}
    </svg>
  )
}

export function MuscleMap({ primary = [], secondary = [], stabilizers = [] }) {
  const t = useT()
  const roles = {}
  stabilizers.forEach((m) => (roles[m] = 'stabilizer'))
  secondary.forEach((m) => (roles[m] = 'secondary'))
  primary.forEach((m) => (roles[m] = 'primary'))
  const listed = [['primary', 'Primary', primary], ['secondary', 'Secondary', secondary], ['stabilizer', 'Stabilising', stabilizers]]
  return (
    <div>
      <div className="flex gap-2">
        <Side label="Front" paths={FRONT} roles={roles} />
        <Side label="Back" paths={BACK} roles={roles} />
      </div>
      <dl className="mt-4 space-y-2">
        {listed.map(([role, label, ids]) => (
          <div key={role} className="flex gap-3 text-sm">
            <dt className="flex w-24 shrink-0 items-center gap-2 self-start text-muted">
              <span className="size-2.5 rounded-full" style={{ background: ROLE_COLORS[role] }} />
              {t(label)}
            </dt>
            <dd>{ids.length ? ids.map((m) => t(MUSCLES[m].name)).join(', ') : '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
