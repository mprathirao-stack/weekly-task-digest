import { Hono } from 'hono'
import { statements } from '../db'
import { parseJsonBody } from '../lib/http'

export const categories = new Hono()

categories.get('/', (c) => {
  const cats = statements.listCategories.all()
  const withTasks = cats.map((cat) => ({
    ...cat,
    tasks: statements.listTasksByCategory.all({ $category_id: cat.id }),
  }))
  return c.json(withTasks)
})

categories.post('/', async (c) => {
  const body = await parseJsonBody<{ name?: string }>(c)
  if (!body) return c.json({ error: 'invalid JSON body' }, 400)
  const name = body.name?.trim()
  if (!name) return c.json({ error: 'name is required' }, 400)

  const maxRow = statements.maxSortOrder.get()
  const nextSortOrder = (maxRow?.max ?? -1) + 1

  try {
    const created = statements.insertCategory.get({ $name: name, $sort_order: nextSortOrder })
    return c.json({ ...created, tasks: [] }, 201)
  } catch {
    return c.json({ error: 'a category with that name already exists' }, 409)
  }
})

categories.delete('/:id', (c) => {
  const id = Number(c.req.param('id'))
  if (!Number.isInteger(id)) return c.json({ error: 'invalid id' }, 400)
  statements.deleteCategory.run({ $id: id })
  return c.body(null, 204)
})

categories.post('/:id/tasks', async (c) => {
  const categoryId = Number(c.req.param('id'))
  if (!Number.isInteger(categoryId)) return c.json({ error: 'invalid category id' }, 400)
  if (!statements.getCategory.get({ $id: categoryId })) return c.json({ error: 'category not found' }, 404)

  const body = await parseJsonBody<{ title?: string }>(c)
  if (!body) return c.json({ error: 'invalid JSON body' }, 400)
  const title = body.title?.trim()
  if (!title) return c.json({ error: 'title is required' }, 400)

  const created = statements.insertTask.get({
    $category_id: categoryId,
    $title: title,
    $created_at: new Date().toISOString(),
  })
  return c.json(created, 201)
})
