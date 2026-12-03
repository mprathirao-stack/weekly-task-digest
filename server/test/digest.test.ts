import { beforeEach, describe, expect, test } from 'bun:test'
import { isoWeek, runWeeklyDigest, type PendingList } from '../src/digest'
import { buildDigestHtml } from '../src/mailer'
import { call, resetDb } from './helpers'

beforeEach(resetDb)

describe('isoWeek', () => {
  test('labels weeks the ISO 8601 way, including at year boundaries', () => {
    expect(isoWeek(new Date(2026, 11, 2))).toBe('2026-W49')
    expect(isoWeek(new Date(2021, 0, 1))).toBe('2020-W53') // a Friday: still the old year's last week
    expect(isoWeek(new Date(2024, 11, 30))).toBe('2025-W01') // a Monday: already the new year's first week
  })

  test('Monday to Sunday share a week', () => {
    expect(isoWeek(new Date(2026, 10, 30))).toBe(isoWeek(new Date(2026, 11, 6)))
    expect(isoWeek(new Date(2026, 11, 7))).not.toBe(isoWeek(new Date(2026, 11, 6)))
  })
})

describe('runWeeklyDigest', () => {
  async function seed() {
    const { json: groceries } = await call('POST', '/categories', { name: 'Groceries' })
    const { json: house } = await call('POST', '/categories', { name: 'House' })
    await call('POST', '/categories', { name: 'Empty' })
    await call('POST', `/categories/${groceries.id}/tasks`, { title: 'Milk' })
    const { json: eggs } = await call('POST', `/categories/${groceries.id}/tasks`, { title: 'Eggs' })
    await call('PATCH', `/tasks/${eggs.id}`, { done: true })
    await call('POST', `/categories/${house.id}/tasks`, { title: 'Fix tap' })
  }

  test('sends only unchecked tasks, grouped by list, skipping lists with nothing pending', async () => {
    await seed()
    const sent: PendingList[][] = []
    const result = await runWeeklyDigest(new Date(2026, 11, 6), async (lists) => {
      sent.push(lists)
    })

    expect(result).toEqual({ status: 'sent', isoWeek: '2026-W49', pendingCount: 2, listCount: 2 })
    expect(sent[0]?.map((l) => [l.name, l.pendingTitles])).toEqual([
      ['Groceries', ['Milk']],
      ['House', ['Fix tap']],
    ])
  })

  test('sends at most once per week, and again the next week', async () => {
    await seed()
    let sends = 0
    const send = async () => {
      sends++
    }
    await runWeeklyDigest(new Date(2026, 11, 6, 18), send) // Sunday 18:00, the cron trigger
    const second = await runWeeklyDigest(new Date(2026, 11, 6, 18, 1), send) // the other trigger
    expect(second.status).toBe('already-sent')
    await runWeeklyDigest(new Date(2026, 11, 13, 18), send)
    expect(sends).toBe(2)
  })

  test('a failed send is not recorded, so the next trigger retries', async () => {
    await seed()
    const failing = async () => {
      throw new Error('SMTP down')
    }
    await expect(runWeeklyDigest(new Date(2026, 11, 6), failing)).rejects.toThrow('SMTP down')
    let sends = 0
    await runWeeklyDigest(new Date(2026, 11, 6), async () => {
      sends++
    })
    expect(sends).toBe(1)
  })

  test('sends nothing when no task is pending', async () => {
    let sends = 0
    const result = await runWeeklyDigest(new Date(2026, 11, 6), async () => {
      sends++
    })
    expect(result.status).toBe('nothing-pending')
    expect(sends).toBe(0)
  })
})

describe('buildDigestHtml', () => {
  test('escapes task text so a title cannot inject HTML into the email', () => {
    const html = buildDigestHtml([
      { id: 1, name: 'Work & home', sort_order: 0, pendingTitles: ['<script>x</script>'] },
    ])
    expect(html).toContain('Work &amp; home')
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;')
    expect(html).not.toContain('<script>')
  })
})
