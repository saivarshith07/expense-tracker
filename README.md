# Expenses

A small invite-only website for tracking expenses by group, category, month and year. Works on phone and desktop.

```
backend/    Supabase database: tables, access rules, and tests for them
frontend/   React website
  src/domain/    money, dates and totals (plain functions)
  src/data/      the Store interface, with a Supabase and a demo version
  src/state/     loading, saving and sharing the ledger
  src/features/  one folder per area of the app
  src/ui/        shared pieces
docs/       design and build plan
```

## Try it on your computer

Needs Node 24.

- `npm install`
- `npm run demo` opens a demo at http://localhost:5183 with made-up data, saved only in that browser
- `npm run demo:phone` also lets a phone on the same Wi-Fi open the demo, at the "Network" address it prints
- `npm test` runs all tests, including the access rules on a real Postgres engine

## Connect the real thing

Use personal accounts for every step.

**1. Supabase**

1. Create a project at supabase.com.
2. In the SQL editor, run each file in `backend/supabase/migrations`, in order.
3. Make yourself the admin. Run this with your own email address, in lower case. Don't save it in this repo.
   `insert into public.invites (email, is_admin) values ('YOUR-ADDRESS', true);`
4. In Authentication, open Hooks. Add a "Before User Created" hook, type Postgres, function `public.check_invite`.
5. In Authentication, open the sign-in providers. Keep Email on, with "Confirm email" on, and everything else off.

**2. Login codes by email**

Supabase's own sender only writes to members of your Supabase team, so codes go out through a Gmail account.

1. Turn on 2-Step Verification for that Google account, then create an app password at myaccount.google.com/apppasswords.
2. In Supabase, under Authentication, Emails, SMTP settings, turn on custom SMTP. Use host `smtp.gmail.com`, port `465`, and the Gmail address as both sender and username. Paste the app password there and nowhere else.
3. Under Templates, change both "Confirm sign up" and "Magic link or OTP" so they show `{{ .Token }}` and no link. New people get the first one, everyone else the second.

Changing the Google account's password cancels the app password. If codes stop arriving, create a new one.

**3. Address**

In Supabase, under Authentication, URL configuration, set the site address to the GitHub Pages address.

**4. GitHub**

1. In the repo settings, under Pages, choose "GitHub Actions" as the source.
2. Under Secrets and variables, Actions, **Variables**, add `SUPABASE_URL` and `SUPABASE_KEY` (the publishable key).
3. Push to `main`. The tests run first, then the site is published.

The secret or `service_role` key must never be put in this repo, in GitHub variables or in the website.

For local work against the real database, copy `frontend/.env.example` to `frontend/.env.local`, fill it in, and use `npm run dev`. `npm run dev:phone` does the same on port 5184 and lets a phone on the same Wi-Fi open it.

## Looking after it

- **Invite or remove friends:** Settings, Friends. Removing someone blocks them but keeps their data. To erase it, delete the user in Supabase under Authentication.
- **The app stopped loading:** the Supabase project may be paused. Open it in the Supabase dashboard and resume it. Nothing is lost.
- **Keep-awake job stopped:** GitHub turns it off after 60 days without repo activity. Turn it on again in the Actions tab.
- **Backups:** the free plan has none. Everyone can download their own expenses in Settings.
- **Privacy:** friends can't see each other's expenses. Whoever owns the Supabase project can see everything in it.
