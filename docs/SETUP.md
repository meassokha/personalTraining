# Telegram Mini App setup

Do steps 1–4 **before** deploying the new code. Without them the app cannot load inside Telegram.

## 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com), region **Southeast Asia (Singapore)**.
2. Open **SQL Editor → New query**, paste all of `supabase/migrations/0001_init.sql`, and run it once. Then do the same with `0002_admin.sql` and `0003_onboarding_yearly_khqr.sql`, each in a new query. Run a new migration **before** deploying the code that needs it.
3. In the project settings, copy the **Project URL** and the **secret** key (or legacy `service_role` key). The secret key gives full access to the database: keep it out of the code and out of chat messages.

## 2. Your KHQR image

Upload it in the app under **Admin panel → KHQR** once the app is deployed. It is stored in Supabase (`app_settings`) and shown on the subscription screen. A `public/khqr.png` file still works as a fallback while nothing has been uploaded.

## 3. Environment variables in Vercel

**Project → Settings → Environment Variables**:

| Name | Value |
| --- | --- |
| `BOT_TOKEN` | From BotFather |
| `WEBHOOK_SECRET` | A long random string (letters, numbers, `_`, `-`) |
| `APP_URL` | `https://training.sokhapro.com` |
| `ADMIN_TELEGRAM_ID` | Your numeric Telegram ID (see step 6) |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SECRET_KEY` | Secret key |
| `SUBSCRIPTION_PRICE` | Text shown to users, for example `$5.00`. Leave empty to keep payments closed |
| `SUBSCRIPTION_DAYS` | `30` |
| `SUBSCRIPTION_YEARLY_PRICE` | For example `$50.00`. Leave empty to offer monthly only |
| `SUBSCRIPTION_YEARLY_DAYS` | `365` |
| `TRIAL_DAYS` | `30` |
| `VITE_BOT_USERNAME` | Bot username without `@` |
| `VITE_REQUIRE_TELEGRAM` | `false` while testing; `true` at launch |

To create a random secret in PowerShell:

```powershell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 40 | ForEach-Object { [char]$_ })
```

## 4. Local settings for the webhook script

Copy `.env.example` to `.env.local` and fill in `BOT_TOKEN`, `WEBHOOK_SECRET` (same value as in Vercel) and `APP_URL`. Git ignores this file.

## 5. Deploy, then register the webhook

Push to the branch Vercel deploys. When the deployment is live:

```powershell
npm run webhook:set
```

## 6. Find your admin ID

Send `/id` to your bot. Put the number in `ADMIN_TELEGRAM_ID` in Vercel and redeploy (environment changes need a new deployment).

## 7. Test checklist

- [ ] `/start` replies with an **Open my coach** button.
- [ ] The app opens in Telegram and after entering your details you can choose the 30-day trial or a subscription.
- [ ] Create a plan, close the app, open it on another device: the plan is there.
- [ ] Upload a payment screenshot: you receive it with **Approve** and **Reject** buttons.
- [ ] Approve it: the user gets a message and the end date moves forward.
- [ ] To test expiry, set the dates in the past in Supabase's SQL Editor (use your own ID):

```sql
update users set trial_ends_at = now() - interval '1 day', paid_until = null where telegram_id = 123456789;
```

## Admin panel

Open it by sending `/admin` to your bot, or from **More → Admin panel** inside the app. It works on your phone and in Telegram Desktop. Only the account in `ADMIN_TELEGRAM_ID` can use it; it does not open in an ordinary browser.

| Tab | What you can do |
| --- | --- |
| **Payments** | See each uploaded screenshot, then approve and activate, or reject. History of past decisions |
| **Users** | Search and filter, activate any number of days by hand (with a private note), or deactivate |
| **KHQR** | Upload, replace or remove the payment code shown to users |
| **Promo codes** | Generate random or custom codes, limit uses and expiry, turn codes off |

- Approving a payment activates it. Use **Users → Activate** for payments you received outside the app, or gifts. Do not do both for one payment, or the days are added twice.
- **Free days** codes apply as soon as the user enters them. **Discount** codes lower the price shown before payment; your KHQR must let the payer type the amount, and you should check the amount received matches.
- Each account can use a code once. A discount on a rejected payment can be used again.

Check after setup:

- [ ] Generate a free-days code and redeem it from a test account.
- [ ] Generate a discount code with 1 use, pay with it, and see the code and price under **Payments**.
- [ ] Activate and deactivate a test account under **Users**.

## How access works

- A new account first enters its details, then chooses the free trial or a subscription. The trial starts only when chosen, and paying first gives up the trial. It is recorded in `trial_claims`; do not delete rows from that table, or that account gets a new trial.
- "One trial per user" means per Telegram account. Someone with a second account gets a second trial.
- Approved payments add days after any trial or paid time still left.
- After expiry, the app shows only the subscription screen and the server refuses to save. Data is kept.

## Before charging real users

- **Telegram's rules:** Telegram requires digital goods sold inside bots and Mini Apps to be paid in [Telegram Stars](https://core.telegram.org/bots/payments-stars). Collecting payment by KHQR inside the app goes against that, and Telegram may restrict the bot or Mini App.
- **Vercel:** the free Hobby plan is for non-commercial use. Move to Pro when you start charging.
- **Supabase:** a free project is paused after about a week with no activity (this is not a time-limited trial). Restore it from the dashboard, or upgrade to avoid pauses.
- **Screenshots can be faked:** always confirm the money in your bank app before approving.
- **Health data:** publish a short privacy notice and have a way to delete a user's data on request (delete their row in `users`).
