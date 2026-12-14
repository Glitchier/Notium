"use client"

import { useEffect, useRef, useState } from "react"
import {
  IconChevronDown,
  IconGripVertical,
  IconPlus,
  IconX,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import type { ListItem } from "@/features/notes"
import { cn } from "@/lib/utils"

export const MAX_ITEMS = 1000 // the server's limit (Google Keep allows under 1,000 too)
const cap = (text: string) => text.slice(0, 1000) // the server's limit per item

export const newItem = (text = "", indent = false): ListItem => ({
  id: crypto.randomUUID(),
  text,
  checked: false,
  indent,
})

type Focus = { id: string; at: number | "end" }

/**
 * A Google Keep style list. One array holds every item; it's shown in two groups (to do, then
 * checked), so un-ticking an item puts it back where it was. Keyboard:
 *   Enter = new item (text after the cursor moves with it) · Backspace at the start = merge into
 *   the item above (or delete an empty one) · Tab / Shift+Tab = indent / outdent ·
 *   ↑ / ↓ at the start / end = previous / next item · Alt+↑ / Alt+↓ = move the item
 * Pasting several lines makes one item per line. Drag the handle to reorder.
 */
export function ChecklistEditor({
  items,
  onChange,
  autoFocus,
}: {
  items: ListItem[]
  onChange: (items: ListItem[]) => void
  autoFocus?: boolean
}) {
  const inputs = useRef(new Map<string, HTMLTextAreaElement>())
  const [focus, setFocus] = useState<Focus | null>(
    autoFocus && items[0] ? { id: items[0].id, at: "end" } : null
  )
  const [dragId, setDragId] = useState<string | null>(null)

  // Put the cursor where the last action wants it, once the new rows exist.
  useEffect(() => {
    if (!focus) return
    const el = inputs.current.get(focus.id)
    if (!el) return
    el.focus()
    const at = focus.at === "end" ? el.value.length : focus.at
    el.setSelectionRange(at, at)
    setFocus(null)
  }, [focus, items])

  const todo = items.filter((i) => !i.checked)
  const done = items.filter((i) => i.checked)

  const update = (id: string, patch: Partial<ListItem>) =>
    onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)))

  const insertAfter = (id: string | null, added: ListItem[]) => {
    if (items.length + added.length > MAX_ITEMS) return false
    const at =
      id === null ? items.length : items.findIndex((i) => i.id === id) + 1
    onChange([...items.slice(0, at), ...added, ...items.slice(at)])
    return true
  }

  const remove = (id: string) => onChange(items.filter((i) => i.id !== id))

  // Moving inside one group (to do or checked) swaps with the neighbour in that group.
  const neighbour = (item: ListItem, step: -1 | 1) => {
    const group = item.checked ? done : todo
    return group[group.findIndex((i) => i.id === item.id) + step]
  }

  const move = (id: string, beforeId: string) => {
    if (id === beforeId) return
    const moving = items.find((i) => i.id === id)!
    const rest = items.filter((i) => i.id !== id)
    const target = rest.findIndex((i) => i.id === beforeId)
    const from = items.findIndex((i) => i.id === id)
    const to = items.findIndex((i) => i.id === beforeId)
    // dragging down lands after the target, dragging up lands before it
    const at = from < to ? target + 1 : target
    onChange([...rest.slice(0, at), moving, ...rest.slice(at)])
  }

  const onKeyDown = (
    item: ListItem,
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.nativeEvent.isComposing) return // typing with an IME (e.g. Hindi, Japanese)
    const el = e.currentTarget
    const start = el.selectionStart
    const end = el.selectionEnd

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      const after = newItem(item.text.slice(end), item.indent)
      after.checked = item.checked
      const next = items.map((i) =>
        i.id === item.id ? { ...i, text: i.text.slice(0, start) } : i
      )
      const at = next.findIndex((i) => i.id === item.id) + 1
      if (next.length >= MAX_ITEMS) return
      onChange([...next.slice(0, at), after, ...next.slice(at)])
      setFocus({ id: after.id, at: 0 })
      return
    }

    if (e.key === "Backspace" && start === 0 && end === 0) {
      if (item.indent) {
        e.preventDefault()
        update(item.id, { indent: false })
        return
      }
      const prev = neighbour(item, -1)
      if (!prev) return
      e.preventDefault()
      onChange(
        items
          .filter((i) => i.id !== item.id)
          .map((i) =>
            i.id === prev.id ? { ...i, text: cap(i.text + item.text) } : i
          )
      )
      setFocus({ id: prev.id, at: prev.text.length })
      return
    }

    if (e.key === "Tab") {
      e.preventDefault()
      // the first item has nothing to sit under
      const canIndent = Boolean(neighbour(item, -1))
      update(item.id, { indent: e.shiftKey ? false : canIndent })
      return
    }

    if ((e.key === "ArrowUp" || e.key === "ArrowDown") && e.altKey) {
      e.preventDefault()
      const other = neighbour(item, e.key === "ArrowUp" ? -1 : 1)
      if (!other) return
      const a = items.findIndex((i) => i.id === item.id)
      const b = items.findIndex((i) => i.id === other.id)
      const next = [...items]
      ;[next[a], next[b]] = [next[b], next[a]]
      onChange(next)
      setFocus({ id: item.id, at: start })
      return
    }

    if (e.key === "ArrowUp" && start === 0 && end === 0) {
      const prev = neighbour(item, -1)
      if (prev) {
        e.preventDefault()
        setFocus({ id: prev.id, at: "end" })
      }
      return
    }

    if (e.key === "ArrowDown" && start === item.text.length) {
      const next = neighbour(item, 1)
      if (next) {
        e.preventDefault()
        setFocus({ id: next.id, at: 0 })
      }
    }
  }

  // Pasting "milk\neggs\nbread" makes three items, like Keep.
  const onPaste = (
    item: ListItem,
    e: React.ClipboardEvent<HTMLTextAreaElement>
  ) => {
    const lines = e.clipboardData
      .getData("text/plain")
      .split(/\r?\n/)
      .map((l) => l.replace(/^\s*(?:[-*•]|\[[ xX]?\]|☐|☑)\s+/, "").trimEnd())
      .filter(Boolean)
    if (lines.length < 2) return
    e.preventDefault()
    const el = e.currentTarget
    const before = item.text.slice(0, el.selectionStart)
    const after = item.text.slice(el.selectionEnd)
    const added = lines.slice(1).map((l) => newItem(cap(l), item.indent))
    added[added.length - 1].text = cap(added[added.length - 1].text + after)
    const room = MAX_ITEMS - items.length
    const kept = added.slice(0, Math.max(0, room))
    const next = items.map((i) =>
      i.id === item.id ? { ...i, text: cap(before + lines[0]) } : i
    )
    const at = next.findIndex((i) => i.id === item.id) + 1
    onChange([...next.slice(0, at), ...kept, ...next.slice(at)])
    const last = kept[kept.length - 1]
    if (last) setFocus({ id: last.id, at: last.text.length - after.length })
  }

  const row = (item: ListItem, draggable: boolean) => (
    <li
      key={item.id}
      className={cn(
        "group flex items-start gap-2 rounded-md py-0.5 pr-1",
        item.indent && "ml-7",
        dragId === item.id && "opacity-40"
      )}
      onDragOver={(e) => {
        if (!dragId || !draggable) return
        e.preventDefault() // allows dropping here
      }}
      onDrop={(e) => {
        e.preventDefault()
        if (dragId) move(dragId, item.id)
        setDragId(null)
      }}
    >
      <span
        draggable={draggable}
        onDragStart={(e) => {
          setDragId(item.id)
          e.dataTransfer.effectAllowed = "move"
        }}
        onDragEnd={() => setDragId(null)}
        aria-hidden
        className={cn(
          "mt-1.5 cursor-grab text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing",
          !draggable && "invisible"
        )}
      >
        <IconGripVertical className="size-4" />
      </span>
      <Checkbox
        className="mt-1.5"
        checked={item.checked}
        onCheckedChange={(v) => update(item.id, { checked: v === true })}
        aria-label={`${item.checked ? "Uncheck" : "Check"} "${item.text || "empty item"}"`}
      />
      <textarea
        ref={(el) => {
          if (el) inputs.current.set(item.id, el)
          else inputs.current.delete(item.id)
        }}
        rows={1}
        value={item.text}
        maxLength={1000}
        placeholder="List item"
        aria-label="List item"
        onChange={(e) =>
          update(item.id, { text: e.target.value.replace(/\n/g, " ") })
        }
        onKeyDown={(e) => onKeyDown(item, e)}
        onPaste={(e) => onPaste(item, e)}
        className={cn(
          "field-sizing-content min-h-7 flex-1 resize-none bg-transparent py-0.5 leading-6 outline-none placeholder:text-muted-foreground/50",
          item.checked && "text-muted-foreground line-through"
        )}
      />
      <Button
        variant="ghost"
        size="icon-xs"
        className="mt-0.5 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
        aria-label={`Delete "${item.text || "empty item"}"`}
        onClick={() => remove(item.id)}
      >
        <IconX />
      </Button>
    </li>
  )

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex flex-col" aria-label="To do">
        {todo.map((i) => row(i, true))}
      </ul>
      <button
        type="button"
        disabled={items.length >= MAX_ITEMS}
        onClick={() => {
          const added = newItem()
          if (insertAfter(todo.at(-1)?.id ?? null, [added]))
            setFocus({ id: added.id, at: 0 })
        }}
        className="flex items-center gap-2 rounded-md py-1 pl-6 text-left text-muted-foreground hover:text-foreground disabled:opacity-50"
      >
        <IconPlus className="size-4" />
        List item
      </button>

      {done.length > 0 && (
        <Collapsible defaultOpen className="border-t pt-2">
          <CollapsibleTrigger className="group/done flex items-center gap-1 rounded-md py-1 text-sm text-muted-foreground hover:text-foreground">
            <IconChevronDown className="size-4 transition-transform group-data-[state=closed]/done:-rotate-90" />
            {done.length} checked {done.length === 1 ? "item" : "items"}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="flex flex-col" aria-label="Checked">
              {done.map((i) => row(i, false))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
