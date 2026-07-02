import { statements, type Category } from '../db'
import { sendWeeklyDigest } from '../mailer'

const META_KEY = 'last_weekly_send_iso_week'

function currentIsoWeek(): string {
  const now = new Date()
  const target = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  const dayNum = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  const weekNum = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  return `${target.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

async function main() {
  const isoWeek = currentIsoWeek()
  const lastSent = statements.getMeta.get({ $key: META_KEY })?.value

  if (lastSent === isoWeek) {
    console.log(`[${new Date().toISOString()}] Already sent digest for ${isoWeek}, skipping.`)
    return
  }

  const categories = statements.listCategories.all()
  const categoriesWithPending = categories
    .map((c) => {
      const pending = statements.listTasksByCategory.all({ $category_id: c.id }).filter((t) => !t.done)
      return { ...c, pendingTitles: pending.map((t) => t.title) }
    })
    .filter((c) => c.pendingTitles.length > 0) as Array<Category & { pendingTitles: string[] }>

  if (categoriesWithPending.length === 0) {
    console.log(`[${new Date().toISOString()}] No pending tasks in any list — nothing to send for ${isoWeek}.`)
    statements.setMeta.run({ $key: META_KEY, $value: isoWeek })
    return
  }

  await sendWeeklyDigest(categoriesWithPending)
  statements.setMeta.run({ $key: META_KEY, $value: isoWeek })

  const totalPending = categoriesWithPending.reduce((sum, c) => sum + c.pendingTitles.length, 0)
  console.log(
    `[${new Date().toISOString()}] Sent digest for ${isoWeek}: ${totalPending} pending item(s) across ${categoriesWithPending.length} list(s).`,
  )
}

main().catch((err) => {
  console.error(`[${new Date().toISOString()}] Failed to send weekly digest:`, err)
  process.exit(1)
})
