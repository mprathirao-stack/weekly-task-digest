import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { Category } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface CategoryPanelProps {
  category: Category
  onAddTask: (categoryId: number, title: string) => Promise<void>
  onToggleTask: (taskId: number, done: boolean) => Promise<void>
  onDeleteTask: (taskId: number) => Promise<void>
  onDeleteCategory: (categoryId: number) => Promise<void>
}

export function CategoryPanel({
  category,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onDeleteCategory,
}: CategoryPanelProps) {
  const [newTitle, setNewTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = newTitle.trim()
    if (!trimmed) return
    setSubmitting(true)
    try {
      await onAddTask(category.id, trimmed)
      setNewTitle('')
    } finally {
      setSubmitting(false)
    }
  }

  const pending = category.tasks.filter((t) => !t.done)
  const done = category.tasks.filter((t) => t.done)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {pending.length} pending &middot; {done.length} done
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            if (confirm(`Delete "${category.name}" and all ${category.tasks.length} of its tasks?`)) {
              onDeleteCategory(category.id)
            }
          }}
        >
          <Trash2 className="size-4" />
          Delete list
        </Button>
      </div>

      <ScrollArea className="h-[360px] rounded-md border">
        <div className="flex flex-col divide-y">
          {category.tasks.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No tasks yet. Add one below.
            </p>
          )}
          {[...pending, ...done].map((task) => (
            <div key={task.id} className="flex items-center gap-3 px-4 py-3">
              <Checkbox
                checked={!!task.done}
                onCheckedChange={(checked) => onToggleTask(task.id, checked === true)}
              />
              <span className={cn('flex-1 text-sm', task.done && 'text-muted-foreground line-through')}>
                {task.title}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-muted-foreground hover:text-destructive"
                onClick={() => onDeleteTask(task.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </ScrollArea>

      <form onSubmit={handleAdd} className="flex gap-2">
        <Input
          placeholder="Add a task…"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
        />
        <Button type="submit" disabled={submitting || !newTitle.trim()}>
          Add
        </Button>
      </form>
    </div>
  )
}
