# iFit

A personal resistance-training planner, exercise coach and workout log. It runs as a Telegram Mini App with accounts, a one-time free trial and monthly or yearly KHQR subscriptions, and also works in a plain browser without an account. No AI API.

Setting up Telegram, Supabase and Vercel: see [docs/SETUP.md](docs/SETUP.md).

## Run it

```powershell
npm install
npm run dev
```

- `npm run dev -- --host` also serves it to your phone on the same Wi-Fi (use the "Network" address shown).
- `npm run build` creates a static site in `dist/` that any static host can serve.
- `npm test` runs the engine tests. `npm run lint` runs Oxlint.

## What is stored where

Inside Telegram, data is saved to the user's account in Supabase, with a copy cached on the device. In a plain browser (including `npm run dev`, which does not serve `/api`), data lives only in `localStorage`. Each browser and each address (for example `localhost` and your Wi-Fi address) has its own copy. Use **Settings → Export / Import backup** to move or protect it.

Personal details and health markers start blank. Enter them in **My Profile**; do not write them into the source. Backup files contain them, so keep backups out of the repository (the `private/` folder is ignored by Git).

## Structure

| Folder | Contents |
| --- | --- |
| `src/data` | Muscle taxonomy, equipment, exercise catalogue |
| `src/engine` | Pure logic: plan generator, substitution, progression, session, analytics, health guidance |
| `src/store` | State actions and the local and remote storage adapters |
| `src/account` | Telegram sign-in and access gate |
| `src/admin` | Admin panel: payments, users, promo codes |
| `api`, `server` | Vercel functions: sign-in, saving, payments, bot webhook |
| `supabase` | Database schema |
| `src/visuals` | Pose solver, 3D viewer, SVG frames, muscle map |
| `src/components`, `src/pages` | UI |

## Extending

- **Add an exercise:** add a `define({...})` entry in `src/data/exercises/`. Reuse a motion from `src/visuals/motions.js` or add one.
- **AI recommendations:** `generatePlan` / `regenerateDay` (`engine/planGenerator.js`) and `findAlternatives` (`engine/substitution.js`) are the seams.

## Limits

- Demonstrations use a procedurally posed, simplified 3D figure, not a medically accurate anatomy model.
- Guidance is general fitness information, not medical advice.
- There is no offline service worker yet.
