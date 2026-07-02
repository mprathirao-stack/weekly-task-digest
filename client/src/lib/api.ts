export interface Task {
  id: number
  category_id: number
  title: string
  done: number
  created_at: string
  completed_at: string | null
}

export interface Category {
  id: number
  name: string
  sort_order: number
  tasks: Task[]
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error ?? `Request failed: ${res.status}`)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  listCategories: () => request<Category[]>('/categories'),
  createCategory: (name: string) =>
    request<Category>('/categories', { method: 'POST', body: JSON.stringify({ name }) }),
  deleteCategory: (id: number) => request<void>(`/categories/${id}`, { method: 'DELETE' }),
  createTask: (categoryId: number, title: string) =>
    request<Task>(`/categories/${categoryId}/tasks`, { method: 'POST', body: JSON.stringify({ title }) }),
  updateTask: (id: number, changes: { done?: boolean; title?: string }) =>
    request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(changes) }),
  deleteTask: (id: number) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
}
