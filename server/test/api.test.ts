import { beforeEach, describe, expect, test } from 'bun:test'
import { call, resetDb } from './helpers'

beforeEach(resetDb)

describe('lists', () => {
  test('creates lists in order and returns them with their tasks', async () => {
    const a = await call('POST', '/categories', { name: '  Groceries ' })
    expect(a.status).toBe(201)
    expect(a.json).toMatchObject({ name: 'Groceries', sort_order: 0, tasks: [] })
    await call('POST', '/categories', { name: 'House' })

    const list = await call('GET', '/categories')
    expect(list.json.map((c: { name: string }) => c.name)).toEqual(['Groceries', 'House'])
  })

  test('rejects a blank name, a duplicate name and a body that is not JSON', async () => {
    expect((await call('POST', '/categories', { name: '   ' })).status).toBe(400)
    await call('POST', '/categories', { name: 'Work' })
    expect((await call('POST', '/categories', { name: 'Work' })).status).toBe(409)
    expect((await call('POST', '/categories', 'not json')).status).toBe(400)
  })

  test('deleting a list deletes its tasks', async () => {
    const { json: cat } = await call('POST', '/categories', { name: 'House' })
    const { json: task } = await call('POST', `/categories/${cat.id}/tasks`, { title: 'Fix tap' })
    expect((await call('DELETE', `/categories/${cat.id}`)).status).toBe(204)
    expect((await call('PATCH', `/tasks/${task.id}`, { done: true })).status).toBe(404)
  })
})

describe('tasks', () => {
  test('adds a task to a list, and refuses one for a list that does not exist', async () => {
    const { json: cat } = await call('POST', '/categories', { name: 'Groceries' })
    const created = await call('POST', `/categories/${cat.id}/tasks`, { title: 'Milk' })
    expect(created.status).toBe(201)
    expect(created.json).toMatchObject({ title: 'Milk', done: 0, completed_at: null })

    expect((await call('POST', '/categories/999/tasks', { title: 'Eggs' })).status).toBe(404)
    expect((await call('POST', `/categories/${cat.id}/tasks`, { title: '' })).status).toBe(400)
  })

  test('checking a task stamps completed_at; unchecking clears it', async () => {
    const { json: cat } = await call('POST', '/categories', { name: 'Groceries' })
    const { json: task } = await call('POST', `/categories/${cat.id}/tasks`, { title: 'Milk' })

    const done = await call('PATCH', `/tasks/${task.id}`, { done: true })
    expect(done.json.done).toBe(1)
    expect(done.json.completed_at).toBeString()

    const undone = await call('PATCH', `/tasks/${task.id}`, { done: false })
    expect(undone.json).toMatchObject({ done: 0, completed_at: null })
  })

  test('renaming keeps the done state, and an empty title is refused', async () => {
    const { json: cat } = await call('POST', '/categories', { name: 'Work' })
    const { json: task } = await call('POST', `/categories/${cat.id}/tasks`, { title: 'Draft' })
    await call('PATCH', `/tasks/${task.id}`, { done: true })

    const renamed = await call('PATCH', `/tasks/${task.id}`, { title: 'Draft plan' })
    expect(renamed.json).toMatchObject({ title: 'Draft plan', done: 1 })
    expect((await call('PATCH', `/tasks/${task.id}`, { title: '  ' })).status).toBe(400)
  })
})
