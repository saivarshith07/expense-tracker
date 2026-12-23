# Expense tracker: design

Date: 2026-12-23
Status: approved by the owner on 2026-12-23, with custom groups added at their request

Items marked **(call)** were chosen by Claude, not asked for by the owner.

## What this is and why

A website where the owner and a few friends each record their own expenses and see where the money goes, by month and by year. The owner already tracks total spend and categories. They want to understand it better: what is essential, what is a choice, and what came up unexpectedly (shoes, bike servicing), including how many times and what for.

It is a small private app for friends, not a commercial product. Friends should still be able to use it without help.

## Goals

- Adding an expense on a phone takes a few seconds.
- Month and year views, split into Essentials, Lifestyle and Occasional.
- For any group: how many purchases, how much, and each one's name, description and date.
- Predefined groups and categories, plus each person's own of both.
- Log in once per device and stay logged in until logging out.
- Works well on phone and desktop.

## Not in version one

Splitting bills (each person enters only their own share), importing old expenses, budgets and alerts, repeating expenses, bank or UPI import, receipt scanning, family sharing, income and savings, payment method, adding expenses offline, a delete-account button.

## It has failed if

- One person can see another person's expenses through the app.
- Someone outside the invite list can use it.
- Adding an expense feels slow, or a failed save loses what was typed.
- The totals do not match the listed expenses.

## Approaches considered

1. **React website + Supabase (picked).** Ready-made login and a Postgres database. Least to build, and suits totals. It depends on Supabase, and free projects can pause.
2. **Next.js, own backend + Postgres.** Full control, but login and API security would be ours to build.
3. **React website + Firebase.** Easy login and strong offline support, but totals and category reports are more awkward.

Option 1 was recommended, and the owner went ahead with it. Hosting is GitHub Pages from a **public** repo in the owner's **personal** GitHub account, never the organisation's.

## Groups and categories

| Group | Test | Predefined categories |
|---|---|---|
| Essentials | Needed, most months | Food, Groceries, Rent, Bills, Fuel & transport, Toiletries |
| Lifestyle | A choice, could cut back | Restaurants, Entertainment, Skincare |
| Occasional | Now and then, often bigger | Clothes, Shoes, Bike servicing, Medical, Gifts, Repairs, Insurance, Other |

"Insurance" as its own category and "Other" are **(call)**.

- Everyone starts with these three groups and can create their own. Every category belongs to exactly one group.
- Groups are created and managed only on the Categories screen, never while adding an expense (decided by the owner).
- Groups can be added, renamed and removed. A group can be removed only once no category, visible or hidden, is in it; the app says to move them first. At least one group must remain. **(call)**
- Each group has a "now and then" setting, on for Occasional and off for the rest. The month view's "without" line leaves out groups with it on, so it also works for custom groups. It is hidden if no group has it on. **(call)**
- Two groups of one person cannot share a name, ignoring capitals. **(call)**
- Each person gets their own copy of the predefined groups and categories on first login. Changes affect only them.
- They can add, rename, move and remove categories.
- Moving a category moves its past expenses too, because the group comes from the category. The app says so before saving. **(call)**
- Removing a category hides it from the picker. Old expenses and totals keep it. It can be restored from the Categories screen. **(call)**
- Two categories of one person cannot share a name, ignoring capitals. Adding a hidden one's name offers to restore it. **(call)**

## Screens

**Log in.** Type your email, then the code sent to it. "I already have a code" skips to the second step, for phones that reload the app while the person reads their mail. The person stays logged in on that device until they log out. Someone not invited sees: "This app is invite-only. Ask the person who shared it to add your email."

**First visit.** Choose a currency, then go straight to the home page.

**Home (the first page).** Decided by the owner on 2026-12-23: adding is the main job, and the reports are secondary.

```
[menu] Expenses
December so far              ₹35,499  >
+----------------------------------+
| Name        [ optional ]         |
| Amount [ ₹ 450 ]  Date [ today ] |
| Group  (Essentials) (Lifestyle)  |
| Category    [ choose one  v ]    |
| Recent: (Gifts) (Skincare) ...   |
| + Add a description              |
| [          Add expense         ] |
+----------------------------------+
This month
  Running shoes    18 Dec · Shoes    ₹6,500
```

- Name comes first and is optional. Names typed before are offered while typing, which also keeps one spelling for later counting. A blank name shows the category instead. The second line of a row says where it belongs: the category, or the group when the category is already the title.
- The total opens the month report. The list shows every expense of this month, the last added first, and each opens for editing.
- Group and Category are separate (asked for by the owner). Group is a row of pills, because a handful of groups is quicker to tap than to open a list for. It only shortens the category list and the shortcuts. None is chosen at first, which lists everything, so a category can still be picked in one step, which selects its group. Tapping the chosen group again clears it. "+ New group" beside the pills adds a group without leaving the form and selects it (the owner first wanted group creation kept off this form, then asked for it here on 2026-12-23). Choosing another group clears a category that isn't in it.
- Category opens a list with icons: from the bottom on a phone, in the middle on a wide screen. A list of eight or more can be searched. Editing an expense uses the same form.

**Expense rows.** Listed under a heading for each day ("Today", "Yesterday", then the weekday and date) with that day's total, so the date isn't repeated on every row. Tapping a row opens it for editing, and a pencil says so. A bin at the end of the row deletes it in place (asked for by the owner).

**Deleting.** An expense is deleted at once, and a bar at the top offers Undo for eight seconds. This replaced an "are you sure?" question: it is quicker, and a question soon gets tapped through unread. Removing a friend still asks first.

**Edit expense.** Opened by tapping an expense. Delete sits beside the title. On a phone the save button stays pinned to the bottom of the screen, on the home page too. There is no Cancel: the back link does that.

**Search.** Its own page, one tap away from a magnifier that is always in the top bar on a phone, and in the menu. It looks through every expense, not only this month, and says how many match and what they add up to. Every word typed must match: in the name, category, group or description, or as the amount (exactly, or as its whole part, so "1250" finds 1,250.50). The search is kept in the address, so coming back from an expense returns to the same results.

**Insights.** The owner called this the most important part. One page for a week (Monday to Sunday), a month or a year, with arrows to earlier ones.

- The total, and how it compares with the period before. While a period is still running it is compared with the same number of days of the one before, so a half-finished week isn't flattered.
- Three figures: the daily average, the number of expenses, and the biggest one.
- A column chart of spending by day, or by month in the year view. Tapping a column reads out its day and amount, because a phone can't hover.
- A ring chart of the split between groups, asked for by the owner as a pie chart. The list under it gives every name, share and amount, so nothing depends on colour, and the shares always add up to 100.
- Top categories and the names bought most, each with how many times, the usual amount and the total. A row opens a search for it.

The group colours are seven hues checked so that neighbouring ones stay apart for colour-blind readers, in light and dark. An eighth group repeats the first colour.

**Menu.** Add expense, Insights and Search, then Reports (By month, By year), then Manage (Categories, Friends for the admin, Settings). Log out sits at the bottom, and in Settings too. A drawer behind a menu button on a phone, always in view on a wide screen.

**Going back.** Every page except the home page starts with a back link that names where it leads: reports, Categories and Settings lead home, a group leads to its month or year, Friends leads to Settings, and an expense returns to the list it was opened from.

**Category icons.** Each category shows an icon picked from its name (fuel, food, groceries and so on), so a person's own categories get one too. Names that match nothing get a wallet.

**Look.** Blue and white ("look A", chosen by the owner from three), with the Figtree typeface bundled in the site. Follows the device's light or dark setting, unless the person picks Light or Dark under Settings, Appearance. That choice is remembered on the device, not in their account.

- The "Recent" shortcuts under Category are the last three different categories used, outlined and on one line so they don't read as more group pills. **(call)**
- "+ New category" adds a category, not a group. It asks only for a name and one of the existing groups, without leaving the screen, then selects the new category.
- If saving fails, the form stays filled in with a clear message and a retry.
- Deleting an expense asks for confirmation.
- After saving, show a short confirmation and clear the form for the next one. **(call)**

**By month.** Total, difference from last month (for the current month, compared with the same days of last month, so a half-finished month is not misleading **(call)**), each group with its total, and the total without the "now and then" groups (at first, just Occasional). Every purchase of the month, by day. Previous and next month.

**Year.** Total, average per month, each group's total, and all 12 months. Tapping a month opens it.
The average divides by the months from the first month with an expense that year to the current month (or December for past years). **(call)**

**Group detail** (same for every group, month or year)

```
OCCASIONAL             [ Month | Year ]
2026:  11 purchases · 36,000
Clothes          4 times    12,000
Bike servicing   3 times     9,500   last: 9 Dec
...
18 Dec  Running shoes                 6,500
        Shoes · Old pair worn out
```

- Tapping a category filters the list. Tapping an expense edits it. Newest first.
- "Last" is the latest date for that category across all time. **(call)**

**Categories.** Add, rename, move, remove and restore categories. Each group has its own "Add category", and a separate "New group" button creates groups.

**Friends (admin only).** Add or remove invited emails, and see who has joined. It never shows anyone's expenses. **(call)**

**Settings.** Currency, download my expenses, log out. Changing currency changes only the symbol and format, never the amounts. **(call)**

Empty months and years show a friendly message and the Add button, not blank charts.

## Data

- **profiles:** user id, currency
- **groups:** id, owner, name, "now and then" or not, display order
- **categories:** id, owner, group, name, hidden or not
- **expenses:** id, owner, category, amount, date, name (optional), description (optional), created and updated times
- **invites:** email, and whether that person is the admin. Only the admin can read or change it.

Rules:
- Amount is an exact decimal with two places, greater than zero. A returned item is handled by editing or deleting the expense.
- Date is a plain calendar date, so time zones never shift it. "Today" is the date on the person's device. Future dates are not allowed. **(call)**
- An expense can only use a category, and a category only a group, belonging to the same person.
- Blank name shows the category name.
- Totals, counts and averages are always calculated from expenses, never stored.

## Login, access and privacy

- Login is by a code sent to the person's email (decided by the owner on 2026-12-23; the first plan was Google sign-in). Google can be added later: the database already accepts it.
- The login is kept in the browser's local storage, so people stay logged in.
- Codes are sent from the owner's personal Gmail through Supabase's custom SMTP setting, because Supabase's own sender only writes to project members.
- Supabase's email login also allows passwords. The app never offers them, and the database rules give a password login nothing, because anyone could set a password on an invited address.
- A Supabase "before user created" hook checks the invite list, ignoring capitals, and rejects everyone else. That hook is available on the free plan. It also rejects any sign-up that is not by email or Google. The default must be to reject.
- Database rules (row-level security) on every table limit each person to their own rows. The website's Supabase address and public key are visible by design, so these rules are the real protection. The secret service key must never be in the repo or the website.
- **Admin:** the owner's personal email is the one admin account (decided by the owner). It is set once, directly in the database, so the address is not in the public repo. The admin uses the app like everyone else, plus the Friends screen.
- The database, not just the screen, enforces that only the admin can read or change the invite list. The admin cannot remove themself or make other admins in the app. **(call)**
- The database rules also check that the person is still invited, so removing someone blocks them straight away.
- The owner can see everyone's data in the Supabase dashboard. The login screen says this in one line. **(call)**
- Removing a friend blocks access but keeps their data, so inviting them again restores it. To erase the data for good, the owner deletes the user in Supabase. **(call)**

## Running it

- Every push to the main branch runs the tests, then publishes to GitHub Pages.
- The site can be installed on a phone's home screen. It is kept on the device so it opens fast, and reloads itself once when a newly published version has downloaded. It needs internet to load and save data, and says so clearly when offline.
- **Pausing.** Supabase pauses free projects after about a week of low activity. A scheduled GitHub job makes a small real database request twice a week. This helps but is not a guarantee: GitHub turns off scheduled jobs in public repos after 60 days without repo activity. The README explains how to turn the job on again and resume a paused project. No data is lost when a project pauses.
- **Backups.** Supabase's free plan has none. The CSV download is each person's own backup: date, group, category, name, description, amount, currency.
- Free plan limits checked on 2026-12-23: 500 MB database, 2 active projects.

## Must be tested

- One person cannot read, change or delete another's expenses, categories or groups, or use another's category or group.
- An email not on the invite list cannot create an account, and a removed friend loses access.
- A friend who is not the admin cannot read or change the invite list, and the admin cannot read friends' expenses through the app.
- Month and year totals, counts, the average, and month and year boundaries.
- Hiding or moving a category keeps past totals correct.
- A failed save keeps the form.
- The full path (first visit, add, edit, delete, month, year, detail) at phone and desktop sizes.

## Accounts: personal only

Decided by the owner, and important to them.

- GitHub, Supabase and the Gmail that sends codes are all created under the owner's **personal** accounts. Never a work or organisation account.
- Before creating the repo, pushing, or creating a project, check which account is active and stop if it is not the personal one.
- Git name and email are set for this repo only, leaving the computer's work settings untouched. Commits use the personal account's GitHub no-reply address, because the repo is public. **(call)**
- No personal or work email address is written in the repo, including this document.

## What the owner must do

All of these use personal accounts.

1. Create a Supabase project.
2. Create a Gmail app password and put it into Supabase, following written steps.
3. Create or approve the public repo in their personal GitHub account, and approve the first push.
4. Log in as admin with the personal email, then add friends' addresses on the Friends screen.

## Left to the builder

Visual style, chart style, libraries, routing on GitHub Pages, code structure, currency list, local development setup, repo name, exact wording.
