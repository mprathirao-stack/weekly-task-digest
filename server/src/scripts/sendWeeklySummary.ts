import { runWeeklyDigest } from '../digest'
import { sendWeeklyDigest } from '../mailer'

async function main() {
  const result = await runWeeklyDigest(new Date(), sendWeeklyDigest)
  const stamp = `[${new Date().toISOString()}]`

  if (result.status === 'already-sent') {
    console.log(`${stamp} Already sent digest for ${result.isoWeek}, skipping.`)
  } else if (result.status === 'nothing-pending') {
    console.log(`${stamp} No pending tasks in any list — nothing to send for ${result.isoWeek}.`)
  } else {
    console.log(
      `${stamp} Sent digest for ${result.isoWeek}: ${result.pendingCount} pending item(s) across ${result.listCount} list(s).`,
    )
  }
}

main().catch((err) => {
  console.error(`[${new Date().toISOString()}] Failed to send weekly digest:`, err)
  process.exit(1)
})
