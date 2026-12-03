import { Database } from 'bun:sqlite'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

// BUTLER_DB_PATH lets the tests use an in-memory database (':memory:').
const DB_PATH = process.env.BUTLER_DB_PATH ?? path.resolve(import.meta.dir, '../../data/butler.sqlite3')
if (DB_PATH !== ':memory:') mkdirSync(path.dirname(DB_PATH), { recursive: true })

export const db = new Database(DB_PATH, { create: true })
db.exec('PRAGMA journal_mode = WAL;')
db.exec('PRAGMA foreign_keys = ON;')

db.exec(`
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    done INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    completed_at TEXT
  );

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
`)

export interface Category {
  id: number
  name: string
  sort_order: number
}

export interface Task {
  id: number
  category_id: number
  title: string
  done: number
  created_at: string
  completed_at: string | null
}

export const statements = {
  listCategories: db.query<Category, []>('SELECT * FROM categories ORDER BY sort_order ASC, id ASC'),
  getCategory: db.query<Category, { $id: number }>('SELECT * FROM categories WHERE id = $id'),
  insertCategory: db.query<Category, { $name: string; $sort_order: number }>(
    'INSERT INTO categories (name, sort_order) VALUES ($name, $sort_order) RETURNING *',
  ),
  deleteCategory: db.query<null, { $id: number }>('DELETE FROM categories WHERE id = $id'),
  maxSortOrder: db.query<{ max: number | null }, []>('SELECT MAX(sort_order) as max FROM categories'),

  listTasksByCategory: db.query<Task, { $category_id: number }>(
    'SELECT * FROM tasks WHERE category_id = $category_id ORDER BY id ASC',
  ),
  listAllTasks: db.query<Task, []>('SELECT * FROM tasks ORDER BY id ASC'),
  listPendingTasks: db.query<Task, []>('SELECT * FROM tasks WHERE done = 0 ORDER BY id ASC'),
  insertTask: db.query<Task, { $category_id: number; $title: string; $created_at: string }>(
    'INSERT INTO tasks (category_id, title, done, created_at) VALUES ($category_id, $title, 0, $created_at) RETURNING *',
  ),
  updateTask: db.query<Task, { $id: number; $title: string | null; $done: number | null; $completed_at: string | null }>(
    `UPDATE tasks SET
       title = COALESCE($title, title),
       done = COALESCE($done, done),
       completed_at = $completed_at
     WHERE id = $id
     RETURNING *`,
  ),
  deleteTask: db.query<null, { $id: number }>('DELETE FROM tasks WHERE id = $id'),
  getTask: db.query<Task, { $id: number }>('SELECT * FROM tasks WHERE id = $id'),

  getMeta: db.query<{ value: string }, { $key: string }>('SELECT value FROM meta WHERE key = $key'),
  setMeta: db.query<null, { $key: string; $value: string }>(
    'INSERT INTO meta (key, value) VALUES ($key, $value) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ),
}
