import { Hono } from 'hono'
import { statements } from '../db'
import { parseJsonBody } from '../lib/http'

export const tasks = new Hono()

tasks.patch('/:id', async (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id)) return c.json({ error: 'invalid id' }, 400)

  const existing = statements.getTask.get({ $id: id })
  if (!existing) return c.json({ error: 'not found' }, 404)

  const body = await parseJsonBody<{ done?: boolean; title?: string }>(c)
  if (!body) return c.json({ error: 'invalid JSON body' }, 400)

  const done = body.done === undefined ? null : body.done ? 1 : 0
  const title = body.title === undefined ? null : body.title.trim()
  if (title === '') return c.json({ error: 'title cannot be empty' }, 400)

  const nextDone = done === null ? existing.done : done
  const completedAt = nextDone ? new Date().toISOString() : null

  const updated = statements.updateTask.get({
    $id: id,
    $title: title,
    $done: done,
    $completed_at: completedAt,
  })
  return c.json(updated)
})

tasks.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id)) return c.json({ error: 'invalid id' }, 400)
  statements.deleteTask.run({ $id: id })
  return c.body(null, 204)
})
