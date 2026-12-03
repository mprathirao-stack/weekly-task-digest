# Résumé and LinkedIn text

Every number below comes from this repository's code and tests. The screenshots use synthetic
tasks.

## Résumé bullet

**Short (one line):**

> Built and shipped Butler, an open-source task tracker (TypeScript, React, Bun, SQLite) with a
> weekly email digest; diagnosed a silent cron failure under WSL2 and made delivery reliable with
> two triggers and a once-a-week guard; 13 automated tests in CI.

**Longer (projects section):**

> **Butler** (open source, TypeScript · React · Bun · Hono · SQLite)
> - Shipped a local-first task tracker end to end: React UI, six validated API endpoints, and a
>   SQLite data model of three tables.
> - Found why a scheduled job failed silently (WSL2 stops its VM when no terminal is open) and
>   fixed delivery with a primary and a backup trigger guarded to send at most once per week,
>   retrying automatically after a failed send.
> - Added a one-command quality check (lint, strict types, 13 tests, production build) that runs
>   in GitHub Actions on every push.

## LinkedIn "Featured" blurb

> **Butler: a to-do list that comes to you**
> To-do lists fail at the review step, not the capture step. Butler keeps tasks in simple lists
> and emails one weekly digest of everything still open. The tricky part was reliability: on a
> Windows laptop running WSL2, cron silently never fires if no terminal is open, so I added a
> second trigger and a once-a-week guard so the email always arrives exactly once. TypeScript,
> React, Bun and SQLite, with automated tests in CI.
