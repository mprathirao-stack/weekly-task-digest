# Roadmap

| Milestone | What | Status |
|---|---|---|
| M1. Lists and tasks | React app and Bun/Hono API over SQLite: lists as tabs, add / check off / delete | Done |
| M2. Weekly digest | HTML email over Gmail SMTP, once per ISO week, cron plus Windows Task Scheduler | Done |
| M3. Hardening | Clear API errors, delete confirmation, first-run fix for a fresh clone, 13 tests, one-command check, CI | Done |
| M4. Better digest | Due dates; a "due this week" section first; flag tasks open longer than a month | Next |
| M5. Organize | Reorder lists, rename lists and tasks from the UI, edit inline | Planned |
| M6. Phone access | Optional hosted version with sign-in, or a read-only link to the latest digest | Planned |

## What I'd do differently

- Start from where the job runs. The scheduling problem came from the machine (WSL2), not the
  code; checking how the trigger behaves when nobody is logged in should come before writing the
  email.
- Write the once-a-week guard and its tests first: it is the one rule that, if wrong, the user
  notices (two emails, or none).
