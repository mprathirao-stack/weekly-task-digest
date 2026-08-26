import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { categories } from './routes/categories'
import { tasks } from './routes/tasks'

const app = new Hono()

app.use('/api/*', cors())
app.route('/api/categories', categories)
app.route('/api/tasks', tasks)

app.onError((err, c) => {
  console.error(`[${new Date().toISOString()}] Unhandled error:`, err)
  return c.json({ error: 'internal server error' }, 500)
})

const port = 5174

export default {
  port,
  fetch: app.fetch,
}

console.log(`Butler server listening on http://localhost:${port}`)
