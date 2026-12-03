# Decision log

**D1. Two triggers, one guard.** On a Windows laptop running WSL2, a Linux cron job only fires if
the WSL VM happens to be running, and WSL2 stops the VM soon after the last terminal closes. So
the digest has two triggers: Windows Task Scheduler (which starts WSL itself) and cron as a
backup. Both call the same script, and the script records the ISO week it last sent for, so at
most one email goes out per week. Trade-off: two things to set up, and Task Scheduler is set up
by hand on the Windows side.

**D2. Record the week only after a successful send.** If the send fails (wrong App Password, no
network), nothing is recorded and the next trigger tries again. Trade-off: if the process died
between sending and recording, the next trigger could send a second email. That is rare, and a
duplicate is better than a missed week. A test covers the retry.

**D3. A week with nothing pending counts as handled.** If every task is done, no email is sent and
the week is recorded, so the backup trigger doesn't check again. Trade-off: tasks added later that
same week wait for next Sunday.

**D4. Local-first.** Data lives in one SQLite file on the machine; there is no account, no server
to host and no cost. Trade-off: no phone access and no sharing.

**D5. Bun's built-in SQLite, not a native driver.** `bun:sqlite` ships with Bun, so there is no
native module to compile during install, a common failure on WSL. Trade-off: the server needs the
Bun runtime.

**D6. Email as the reminder channel.** The inbox is already checked every day; a push
notification would need a phone app. Gmail SMTP with an App Password keeps it free. Credentials
live in a git-ignored `.env`; only `.env.example` is committed. Trade-off: Gmail-specific setup.

**D7. Validate at the API, not only in the UI.** Blank names and titles get a 400, a duplicate list
name a 409, a missing list or task a 404, a body that isn't JSON a 400. Task and list names are
HTML-escaped in the email. Trade-off: a little more code in each route, all of it tested.

**D8. The digest logic is separate from sending.** `runWeeklyDigest` takes the send function as an
argument, so tests check the grouping, the once-a-week guard and the retry with a fake sender and
an in-memory database, without ever sending an email. Trade-off: one more small module.
