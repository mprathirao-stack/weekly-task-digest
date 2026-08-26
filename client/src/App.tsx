import { useEffect, useState } from 'react'
import { api, type Category } from '@/lib/api'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import { AddCategoryDialog } from '@/components/AddCategoryDialog'
import { CategoryPanel } from '@/components/CategoryPanel'

function App() {
  const [categories, setCategories] = useState<Category[]>([])
  const [activeTab, setActiveTab] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    void refresh()
  }, [])

  async function refresh() {
    try {
      const cats = await api.listCategories()
      setCategories(cats)
      setActiveTab((prev) => (prev && cats.some((c) => String(c.id) === prev) ? prev : String(cats[0]?.id ?? '')))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateCategory(name: string) {
    const created = await api.createCategory(name)
    setCategories((prev) => [...prev, created])
    setActiveTab(String(created.id))
  }

  async function handleDeleteCategory(categoryId: number) {
    try {
      await api.deleteCategory(categoryId)
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete list')
    }
  }

  async function handleAddTask(categoryId: number, title: string) {
    try {
      const task = await api.createTask(categoryId, title)
      setCategories((prev) =>
        prev.map((c) => (c.id === categoryId ? { ...c, tasks: [...c.tasks, task] } : c)),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add task')
    }
  }

  async function handleToggleTask(taskId: number, done: boolean) {
    try {
      const updated = await api.updateTask(taskId, { done })
      setCategories((prev) =>
        prev.map((c) => ({
          ...c,
          tasks: c.tasks.map((t) => (t.id === taskId ? updated : t)),
        })),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update task')
    }
  }

  async function handleDeleteTask(taskId: number) {
    try {
      await api.deleteTask(taskId)
      setCategories((prev) =>
        prev.map((c) => ({ ...c, tasks: c.tasks.filter((t) => t.id !== taskId) })),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete task')
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Butler</h1>
          <p className="text-sm text-muted-foreground">
            Your lists, with a weekly nudge for what's still pending.
          </p>
        </div>
        <AddCategoryDialog onCreate={handleCreateCategory} />
      </header>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {!loading && !error && categories.length === 0 && (
        <div className="rounded-md border border-dashed p-10 text-center text-sm text-muted-foreground">
          No lists yet. Create one to get started.
        </div>
      )}

      {!loading && categories.length > 0 && (
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            {categories.map((c) => {
              const pendingCount = c.tasks.filter((t) => !t.done).length
              return (
                <TabsTrigger key={c.id} value={String(c.id)} className="gap-1.5">
                  {c.name}
                  {pendingCount > 0 && (
                    <Badge variant="secondary" className="h-4.5 px-1.5 text-[10px]">
                      {pendingCount}
                    </Badge>
                  )}
                </TabsTrigger>
              )
            })}
          </TabsList>
          {categories.map((c) => (
            <TabsContent key={c.id} value={String(c.id)}>
              <CategoryPanel
                category={c}
                onAddTask={handleAddTask}
                onToggleTask={handleToggleTask}
                onDeleteTask={handleDeleteTask}
                onDeleteCategory={handleDeleteCategory}
              />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </div>
  )
}

export default App
