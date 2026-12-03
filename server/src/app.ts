import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { categories } from './routes/categories'
import { tasks } from './routes/tasks'

export const app = new Hono()

app.use('/api/*', cors())
app.route('/api/categories', categories)
app.route('/api/tasks', tasks)

app.onError((err, c) => {
  console.error(`[${new Date().toISOString()}] Unhandled error:`, err)
  return c.json({ error: 'internal server error' }, 500)
})
