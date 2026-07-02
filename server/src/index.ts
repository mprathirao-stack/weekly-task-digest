import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { categories } from './routes/categories'
import { tasks } from './routes/tasks'

const app = new Hono()

app.use('/api/*', cors())
app.route('/api/categories', categories)
app.route('/api/tasks', tasks)

const port = 5174

export default {
  port,
  fetch: app.fetch,
}

console.log(`Butler server listening on http://localhost:${port}`)
