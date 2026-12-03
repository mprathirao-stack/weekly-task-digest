# One-pager: Butler (weekly task digest)

## Problem

Task lists go stale. Adding a task is easy; reviewing the list is the step that gets skipped, so
open items sit unnoticed for weeks. Most to-do apps wait for you to open them, which is exactly
the habit that fails.

## Users

| User | What they need |
|---|---|
| **Someone running a household or side projects** | Keep separate lists (Groceries, House, Errands) without an account or a subscription. |
| **The same person on Sunday evening** | One email with everything still open, grouped by list, without opening the app. |

## Success measures

- The digest arrives every week it should, including weeks the laptop's terminals were closed.
- Never more than one digest in a week, however many triggers fire.
- A failed send (wrong password, Gmail down) is retried by the next trigger, not silently dropped.
- Setup from a clean clone in about a minute; the email is optional.

## Scope

**In:** lists and tasks (add, check off, delete; delete a list with confirmation), pending
counts, a local SQLite database, a weekly HTML digest over Gmail SMTP, scheduling with cron and
Windows Task Scheduler, tests and CI.

**Not now:** due dates, reminders per task, sharing, sign-in, phone access, hosting. See
[`roadmap.md`](roadmap.md).
