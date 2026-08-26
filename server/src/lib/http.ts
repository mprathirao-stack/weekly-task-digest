import type { Context } from 'hono'

export async function parseJsonBody<T>(c: Context): Promise<T | null> {
  try {
    return await c.req.json<T>()
  } catch {
    return null
  }
}
