# Expense Tracker Implementation Plan

> **For agentic workers:** implement task by task, tests first. Do not commit or push without the owner's OK.

**Goal:** A phone and desktop website where invited friends log in with Google and track expenses by group, month and year.

**Architecture:** A static React app talks to Supabase through one `Store` interface. Postgres row-level security is the real protection. A demo store implements the same interface in memory, for tests and for trying the app before Supabase exists. All of a person's expenses are loaded once and totals are calculated by pure functions.

**Tech Stack:** Vite, React, TypeScript, React Router (hash routes, for GitHub Pages), supabase-js, plain CSS, Vitest, Testing Library, PGlite (Postgres in-process, for database tests).

**Spec:** `docs/superpowers/specs/2026-12-23-expense-tracker-design.md`

## Layout

One repo, npm workspaces (decided by the owner): `backend/` holds the Supabase database, access rules and their tests; `frontend/` holds the website. Task paths below are inside those folders: Task 1 in `backend/`, Tasks 2 to 4 in `frontend/`.

## Global Constraints

- Personal accounts only. No email addresses, service keys or tokens in the repo.
- Money is integer cents in code and `numeric(12,2)` in the database. Dates are `YYYY-MM-DD` strings, never `Date` round-trips through UTC.
- Friendly messages only; never show a raw database error.
- Files under 300 lines.

## Review Focus

1. A save whose reply is lost, then retried: one expense, not two. Client makes the id; the store upserts. (Task 3)
2. More than 1,000 expenses: Supabase returns 1,000 rows per request by default, so load in pages. (Task 3)
3. Amount typed as `1,25,000`, `1,250.50` or `12,50`: read correctly, never 100 times too big. (Task 2)
4. Phone and laptop both open: the older one refreshes when it comes back into view. (Task 4)
5. CSV text starting with `=` must not run as a spreadsheet formula. (Task 2)

---

### Task 1: Database and access rules

**Files:** `supabase/migrations/0001_init.sql`, `tests/helpers.ts`, `tests/access.test.ts`

**Produces:** tables `profiles`, `groups`, `categories`, `expenses`, `invites`; functions
`my_account() -> {invited, admin, currency}`, `start_account(p_currency text)`,
`list_friends() -> (email, is_admin, joined)`, `check_invite(event jsonb) -> jsonb` (sign-up hook), `ping() -> int`.

- [ ] Tests, each run as the `authenticated` role with a chosen user:
  - A cannot select, update or delete B's groups, categories or expenses
  - A cannot insert a row owned by B, use B's category on an expense, or B's group on a category
  - `anon` can read no table
  - hook rejects an uninvited email with 403 and accepts an invited one in any letter case
  - a removed friend reads and writes nothing; inviting again restores their data
  - a non-admin cannot read, add or remove invites, or call `list_friends`
  - the admin cannot read a friend's expenses, delete their own invite, or add another admin
  - `start_account` creates 3 groups and 16 categories; calling it twice does not duplicate them
  - deleting a user deletes all their rows
  - amount 0 or less is refused; duplicate names ignoring case are refused; a group with categories cannot be deleted
- [ ] Write the migration until they pass.

### Task 2: Pure logic

**Files:** `src/lib/{types,dates,money,summary,csv}.ts`, `tests/lib/*.test.ts`

**Produces:**
- `parseAmount(text): number | null` (cents), `formatMoney(cents, currency): string`
- `todayISO(now?)`, `monthOf(date)`, `shiftMonth(month, by)`, `daysInMonth(month)`
- `summarise(data, period): Summary` with total, count, per-group and per-category totals, counts and last date; `period` is `YYYY` or `YYYY-MM`
- `compareWithLastMonth(expenses, month, today): number`
- `yearAverage(expenses, year, today): number`, `monthTotals(expenses, year): number[12]`
- `toCsv(data, currency): string`

- [ ] Tests: month and year boundaries; hidden and moved categories; part-month comparison including 31 March against February; average from the first month used; amounts in Review Focus 3; CSV quoting and formulas.
- [ ] Implement.

### Task 3: Store

**Files:** `src/data/{store,defaults,demoStore,supabaseStore}.ts`, `tests/data/*.test.ts`

**Produces:** `Store` interface, `StoreError` with kind `offline | duplicate | in-use | denied | unknown`, `messageFor(error)`, `createDemoStore()`, `createSupabaseStore(client)`.

- [ ] Tests: retry with the same id gives one expense; loads 2,500 rows over three pages; database error codes map to the right kind.
- [ ] Implement.

### Task 4: Screens

**Files:** `src/App.tsx`, `src/state/*`, `src/screens/{Login,Welcome,ExpenseForm,Month,Year,GroupDetail,Categories,Friends,Settings}.tsx`, `src/components/*`, `src/styles.css`, `tests/ui/*.test.tsx`

- [ ] Tests against the demo store: first visit to first expense; add, edit, delete; failed save keeps the form; double tap saves once; "+ New" category from the form selects it and offers no way to create a group; new group on the Categories screen then appears in the form; hidden category keeps totals; Friends link only for the admin.
- [ ] Implement. Bottom bar on phones, side bar on desktop, light and dark.
- [ ] Check in a real browser at 375 px and desktop widths.

### Task 5: Going live

**Files:** `.github/workflows/{deploy,keep-awake}.yml`, web app manifest and icon, `README.md`

- [ ] Deploy runs tests and build before publishing. Keep-awake calls `ping` twice a week.
- [ ] README: Supabase setup, Google sign-in, first admin, resuming a paused project, re-enabling the scheduled job.
- [ ] With the owner: create the Supabase project and Google client, check the GitHub account is the personal one, get an OK, then push.
