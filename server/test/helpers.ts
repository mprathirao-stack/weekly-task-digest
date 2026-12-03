import { app } from '../src/app'
import { db } from '../src/db'

export function resetDb() {
  // Never wipe a real database: the tests must run with the in-memory one (see test/setup.ts).
  if (process.env.BUTLER_DB_PATH !== ':memory:') throw new Error('tests must run with BUTLER_DB_PATH=:memory:')
  db.exec('DELETE FROM tasks; DELETE FROM categories; DELETE FROM meta;')
}

// Responses are loosely typed on purpose: the tests check their shape with expect().
export async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const res = await app.request(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
  const json = res.status === 204 ? null : await res.json()
  return { status: res.status, json }
}
