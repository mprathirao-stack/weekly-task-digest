# Butler: weekly task digest

[![check](https://github.com/mprathirao-stack/weekly-task-digest/actions/workflows/check.yml/badge.svg)](https://github.com/mprathirao-stack/weekly-task-digest/actions/workflows/check.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![License: MIT](https://img.shields.io/badge/license-MIT-green)

A small, local-first task tracker: keep tasks in lists you make (Groceries, House, Errands), and
get one email a week listing everything still open, grouped by list. Built for anyone whose to-do
list goes stale because nobody looks at it.

![Butler with synthetic tasks: three lists as tabs with pending counts, the Groceries list showing 3 pending and 2 done](docs/img/app.png)

**Try it:** run it locally in 60 seconds with the commands [below](#run-it-in-60-seconds). The
screenshots use made-up tasks.

## Why I built this

To-do apps are good at collecting tasks and bad at bringing them back. The list only works if
someone reviews it, and the review is the step that gets skipped. Butler's whole product is that
review: a weekly digest of what's still open, sent whether or not you opened the app.

The interesting part turned out to be the scheduling, not the list. Butler runs on a Windows
laptop under WSL2, where a plain Linux cron job **fails silently**: WSL2 shuts its Linux VM down
soon after the last terminal closes, so if nothing is open at 6 pm on Sunday, cron never fires and
nothing logs an error. Getting the email to arrive every week meant thinking like an operator: a
reliable trigger, a backup trigger, and a guarantee that two triggers never mean two emails.

It speaks to **technical program and product roles in internal tools, automation and platform
reliability**: a small product shipped end to end (UI, API, database, scheduled job), an
idempotent batch job, and root-causing a silent failure in a scheduled process.

## What I decided

| Decision | Why | Trade-off |
|---|---|---|
| **Two triggers, one guard** (Windows Task Scheduler plus cron, both calling the same script) | Task Scheduler wakes WSL even when no terminal is open; cron is a free backup. A record of the last week sent means at most one email per week, whichever fires first. | Two things to set up instead of one, and Task Scheduler is set up by hand on Windows. |
| **The week is recorded only after a successful send** | If Gmail is down or the password is wrong, the next trigger tries again instead of the week being silently skipped. | A crash between "sent" and "recorded" could send twice; rare, and a duplicate beats a missed week. |
| **Local-first: SQLite on the machine, no account, no cloud** | Personal tasks stay on the laptop; nothing to host or pay for. | No phone access and no sharing; one machine is the source of truth. |
| **Email over Gmail SMTP with an App Password** | Email is the one inbox already checked every day; no new app to open. | Needs a Google App Password, and credentials sit in a git-ignored `.env`. |
| **Bun's built-in SQLite instead of a native driver** | No native module to compile, which is a common install failure on WSL. | Ties the server to the Bun runtime. |

Each decision is written up in [`docs/decisions.md`](docs/decisions.md).

## Results

- **A working app:** lists as tabs with live pending counts, add / check off / delete tasks,
  delete a list (with confirmation) and all its tasks.
- **Six API endpoints** (Hono) over **three SQLite tables** (lists, tasks, and a small key-value
  table that remembers the last week sent).
- **A weekly digest** of pending tasks grouped by list, sent at most once per ISO week, with a
  manual `send:weekly:now` command for testing.
- **Quality:** 13 automated tests (API validation and behaviour, the once-a-week guard, retry after
  a failed send, ISO week boundaries, HTML escaping in the email). Lint, strict type checks, tests
  and a production build run in one command and in GitHub Actions on every push.

<img src="docs/img/digest-email.png" alt="The weekly digest email built from the same synthetic tasks: pending items grouped under Groceries, House and Errands" width="420">

The digest above was rendered from the email template with synthetic tasks; nothing was sent.

## Tech stack

TypeScript (strict) · React 19 · Vite · Tailwind CSS v4 · shadcn/ui · Bun · Hono · SQLite
(`bun:sqlite`) · Nodemailer · oxlint · `bun test` · GitHub Actions

## Run it in 60 seconds

Needs [Bun](https://bun.sh).

```bash
git clone https://github.com/mprathirao-stack/weekly-task-digest && cd weekly-task-digest
bun install
bun run dev            # API on :5174, app on http://localhost:5173
```

Open the app, add a list, add some tasks. Data is saved in `data/butler.sqlite3` (git-ignored).

Other commands:

```bash
bun run check          # lint, type checks, tests, production build
bun run test           # tests only (in-memory database; your data is never touched)
```

### Turn on the weekly email (optional)

1. Turn on 2-Step Verification for your Google account, then create an App Password at
   https://myaccount.google.com/apppasswords.
2. `cp .env.example .env` and fill in `GMAIL_USER`, `GMAIL_APP_PASSWORD` and `RECIPIENT_EMAIL`.
   `.env` is git-ignored and never committed.
3. `bun run send:weekly:now` sends this week's digest right away. Running it again in the same
   week prints "already sent" and does nothing.
4. Schedule it (below).

### Scheduling

- **Linux or macOS:** `bun run cron:install` adds a crontab entry for Sundays at 18:00 (it won't
  add a second one if it's already there). Output goes to `logs/weekly-summary.log`.
- **Windows with WSL2:** cron alone isn't reliable, because WSL2 stops its VM when no terminal is
  open. Also add a Windows Task Scheduler task: *Create Task*, "Run whether user is logged on or
  not", trigger weekly on Sunday at 18:00, action `wsl.exe` with arguments
  `-d Ubuntu -- /path/to/weekly-task-digest/scripts/run-weekly-summary.sh`. Under Settings, tick "Run task as
  soon as possible after a scheduled start is missed" so a week the laptop was off catches up.
  Both triggers can stay on: the weekly guard sends at most one email.

## How it works

```mermaid
flowchart LR
    UI["React app<br/>Vite, :5173"] -->|"/api"| API["Hono API<br/>Bun, :5174"]
    API --> DB[("SQLite<br/>data/butler.sqlite3")]
    T["Task Scheduler / cron"] --> SH["scripts/run-weekly-summary.sh"]
    SH --> D["digest.ts<br/>once per ISO week"]
    D -->|"reads open tasks"| DB
    D --> ML["mailer.ts"]
    ML --> G["Gmail SMTP"]
```

- **`server/src/db.ts`**: creates the three tables on first run and holds every SQL statement in
  one place.
- **`server/src/routes/`**: the API. Lists (`categories.ts`): list, create, delete, add a task.
  Tasks (`tasks.ts`): check off, rename, delete. Every input is validated; bad input gets a 400,
  a duplicate list name a 409, a missing list or task a 404.
- **`server/src/digest.ts`**: the weekly job's logic: which week it is, which tasks are pending in
  which lists, and the once-a-week guard. The send function is passed in, so tests use a fake.
- **`server/src/mailer.ts`**: builds the email's HTML (escaping task text) and sends it over
  Gmail SMTP.
- **`client/src/`**: the React app. `App.tsx` holds the state and calls the API through
  `lib/api.ts`; `components/` has the list panel and the "Add list" dialog, built on shadcn/ui.
- **`server/test/`**: the tests, run against an in-memory database.

### The weekly email

```mermaid
flowchart TD
    T["Trigger: cron or Task Scheduler"] --> W{"Already sent<br/>this ISO week?"}
    W -->|yes| X["Stop"]
    W -->|no| P{"Any open tasks?"}
    P -->|no| R["Record the week"]
    P -->|yes| S["Send the digest,<br/>grouped by list"]
    S -->|sent| R
    S -->|"failed (Gmail down,<br/>wrong password)"| F["Week not recorded:<br/>the next trigger retries"]
```

### Data model

```mermaid
erDiagram
    categories ||--o{ tasks : holds
    categories {
        int id PK
        text name "unique"
        int sort_order
    }
    tasks {
        int id PK
        int category_id FK "deleted with its list"
        text title
        int done
        text created_at
        text completed_at
    }
    meta {
        text key PK "last_weekly_send_iso_week"
        text value
    }
```

## What's next

See [`docs/roadmap.md`](docs/roadmap.md): due dates and a "this week" section in the digest,
reordering lists, an optional reminder for tasks open longer than a month, and a hosted version
for phone access.

## Docs

- [`docs/one-pager.md`](docs/one-pager.md): the problem, users, success measures and scope
- [`docs/decisions.md`](docs/decisions.md): the decision log
- [`docs/roadmap.md`](docs/roadmap.md): milestones
- [`docs/resume-and-linkedin.md`](docs/resume-and-linkedin.md): résumé bullet and LinkedIn blurb

## License

MIT. See [LICENSE](LICENSE).
