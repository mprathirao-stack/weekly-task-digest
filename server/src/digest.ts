import { statements, type Category } from './db'

export type PendingList = Category & { pendingTitles: string[] }

export type DigestResult =
  | { status: 'already-sent'; isoWeek: string }
  | { status: 'nothing-pending'; isoWeek: string }
  | { status: 'sent'; isoWeek: string; pendingCount: number; listCount: number }

const META_KEY = 'last_weekly_send_iso_week'

/** ISO 8601 week label for a date, e.g. "2026-W49". Weeks start on Monday. */
export function isoWeek(date: Date): string {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const weekNum = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

/** Every list that still has unchecked tasks, in list order, with those tasks' titles. */
export function pendingByList(): PendingList[] {
  return statements.listCategories
    .all()
    .map((c) => ({
      ...c,
      pendingTitles: statements.listTasksByCategory
        .all({ $category_id: c.id })
        .filter((t) => !t.done)
        .map((t) => t.title),
    }))
    .filter((c) => c.pendingTitles.length > 0)
}

/**
 * Sends at most one digest per ISO week. The week is recorded only after a successful send,
 * so a failed send is retried by the next trigger.
 */
export async function runWeeklyDigest(
  now: Date,
  send: (lists: PendingList[]) => Promise<void>,
): Promise<DigestResult> {
  const week = isoWeek(now)
  if (statements.getMeta.get({ $key: META_KEY })?.value === week) {
    return { status: 'already-sent', isoWeek: week }
  }

  const lists = pendingByList()
  if (lists.length > 0) await send(lists)
  statements.setMeta.run({ $key: META_KEY, $value: week })

  if (lists.length === 0) return { status: 'nothing-pending', isoWeek: week }
  const pendingCount = lists.reduce((sum, c) => sum + c.pendingTitles.length, 0)
  return { status: 'sent', isoWeek: week, pendingCount, listCount: lists.length }
}
