import { app } from './app'

const port = 5174

export default {
  port,
  fetch: app.fetch,
}

console.log(`Butler server listening on http://localhost:${port}`)
