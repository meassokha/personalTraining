# My Resistance Coach

A personal resistance-training planner, exercise coach and workout log. It runs entirely in the browser: no account, no server, no AI API.

## Run it

```powershell
npm install
npm run dev
```

- `npm run dev -- --host` also serves it to your phone on the same Wi-Fi (use the "Network" address shown).
- `npm run build` creates a static site in `dist/` that any static host can serve.
- `npm test` runs the engine tests. `npm run lint` runs Oxlint.

## What is stored where

Data lives in this browser's `localStorage`. Each browser and each address (for example `localhost` and your Wi-Fi address) has its own copy. Use **Settings → Export / Import backup** to move or protect it.

Personal details and health markers start blank. Enter them in **My Profile**; do not write them into the source. Backup files contain them, so keep backups out of the repository (the `private/` folder is ignored by Git).

## Structure

| Folder | Contents |
| --- | --- |
| `src/data` | Muscle taxonomy, equipment, exercise catalogue |
| `src/engine` | Pure logic: plan generator, substitution, progression, session, analytics, health guidance |
| `src/store` | State actions and the storage adapter |
| `src/visuals` | Pose solver, 3D viewer, SVG frames, muscle map |
| `src/components`, `src/pages` | UI |

## Extending

- **Add an exercise:** add a `define({...})` entry in `src/data/exercises/`. Reuse a motion from `src/visuals/motions.js` or add one.
- **Backend (e.g. Supabase):** replace `src/store/storage.js` with an adapter offering `load`, `save` and `clear`. A remote adapter also needs `StoreProvider` to load asynchronously.
- **AI recommendations:** `generatePlan` / `regenerateDay` (`engine/planGenerator.js`) and `findAlternatives` (`engine/substitution.js`) are the seams.

## Limits

- Demonstrations use a procedurally posed, simplified 3D figure, not a medically accurate anatomy model.
- Guidance is general fitness information, not medical advice.
- There is no offline service worker yet.
