# Butler

A local task tracker: organize tasks under lists you create (Groceries, House, Work, ...), then get
a weekly email listing everything still pending, grouped by list. Runs entirely on this machine.

## Stack

- Client: Vite + React + TypeScript + Tailwind CSS v4 + shadcn/ui
- Server: Bun + Hono + `bun:sqlite` (no native module compilation needed)
- Email: Nodemailer over Gmail SMTP
- Scheduling: Windows Task Scheduler (primary) + Linux crontab (redundant), both call the same script

## First-time setup

```
bun install                      # installs client + server workspaces
cp .env.example .env              # then fill in your Gmail credentials, see below
```

### 1. Gmail App Password

Google no longer allows plain-password SMTP. You need an **App Password**:

1. Enable 2-Step Verification on your Google account, if not already on: https://myaccount.google.com/security
2. Go to https://myaccount.google.com/apppasswords and generate a new App Password (any name, e.g. "Butler").
3. Copy the 16-character password into `.env`:

```
GMAIL_USER=you@gmail.com
GMAIL_APP_PASSWORD=xxxxxxxxxxxxxxxx
RECIPIENT_EMAIL=you@gmail.com
```

`.env` is gitignored — your credentials never leave this machine and are never committed.

### 2. Run the app

```
bun run dev
```

This starts the API server (port 5174) and the Vite dev client (usually port 5173, or the next free
port if that's taken — check the terminal output). Open the printed client URL, create a list, add
some tasks.

### 3. Test the weekly email without waiting for Sunday

```
bun run send:weekly:now
```

This groups all pending (unchecked) tasks by list and emails them to `RECIPIENT_EMAIL`. It's safe to
re-run — it only sends once per ISO week; re-running in the same week just logs "already sent" and
does nothing.

## Scheduling the weekly send

Because this runs under **WSL2**, a plain Linux cron job is not reliable on its own: WSL2 shuts its
VM down a few seconds after the last attached terminal/process closes, so if nothing happens to be
open at the scheduled time, cron simply never fires — silently, with no error. To make the weekly
email actually arrive every week regardless of whether you have a WSL terminal open, set up **both**
triggers below. They call the same script and are protected against double-sending by the ISO-week
guard, so having both is safe.

### Primary trigger: Windows Task Scheduler (do this — it's the one that's actually reliable)

This has to be configured from the Windows side, since Task Scheduler isn't accessible from this
Linux shell. Steps:

1. Open **Task Scheduler** on Windows (search the Start menu).
2. **Action → Create Task…** (not "Create Basic Task", so you get the "run whether logged on or not" option).
3. **General tab**: name it "Butler weekly digest". Select **Run whether user is logged on or not**.
4. **Triggers tab → New…**: Weekly, recur every 1 week, check **Sunday**, set the time to **6:00:00 PM**
   (adjust to your preference — this is when the email will go out).
5. **Actions tab → New…**:
   - Program/script: `wsl.exe`
   - Add arguments: `-d Ubuntu -- <absolute-path-to-this-project>/scripts/run-weekly-summary.sh`
     Get the absolute path by running `pwd` inside this project folder from a WSL terminal, e.g.
     `/home/<you>/Projects/Butler`. (Omitting `-u` runs it as the distro's default user, which is you.)
6. **Conditions/Settings tabs**: defaults are fine. Under Settings, consider checking "Run task as soon
   as possible after a scheduled start is missed" so a missed week (e.g. laptop off) catches up when
   you next turn the machine on.
7. Save. You'll be prompted for your Windows account password since "run whether logged on or not" was selected.

To test it fires correctly, right-click the task in Task Scheduler and choose **Run**, then check
`logs/weekly-summary.log` in this project for the result.

### Secondary/redundant trigger: Linux crontab

Already installed for you (via `bun run cron:install`, which runs `scripts/install-cron.sh`) — fires
every Sunday at 18:00 *if* WSL happens to be running at that moment. Harmless to leave in place
alongside the Task Scheduler entry; the ISO-week guard means at most one email goes out per week no
matter which trigger fires first. Verify what's installed any time with:

```
crontab -l
```

## Project layout

```
client/    Vite + React + TS + Tailwind + shadcn/ui frontend
server/    Bun + Hono API, bun:sqlite storage, weekly digest script
scripts/   cron entrypoint + installer, called by both triggers above
data/      butler.sqlite3 (created on first run, gitignored)
logs/      weekly-summary.log (cron/Task Scheduler output lands here)
```

## npm(bun) scripts (root)

- `bun run dev` — client + server, both with hot reload
- `bun run build` — production client build (`client/dist`)
- `bun run cron:install` — idempotently installs the Linux crontab entry
- `bun run send:weekly:now` — manually trigger the weekly digest, for testing
