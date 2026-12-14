"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { type NotePatch, useUpdateNote } from "@/features/notes"

/**
 * Collects changes (title, body, pictures…) and sends ONE PATCH 800 ms after the last change.
 * Avoids the three autosave bugs from guide 04, step 6:
 *  1. flooding: one request per pause, not per keystroke
 *  2. out-of-order saves: useUpdateNote's `scope` queues them
 *  3. losing the last edit: flush on unmount and warn before closing the tab
 */
export function useAutosave(id: string, delay = 800) {
  const { mutate, isPending } = useUpdateNote(id)
  const pending = useRef<NotePatch>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [dirty, setDirty] = useState(false)

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    if (Object.keys(pending.current).length === 0) return
    mutate(pending.current)
    pending.current = {}
    setDirty(false)
  }, [mutate])

  const queue = useCallback(
    (patch: NotePatch, immediate = false) => {
      pending.current = { ...pending.current, ...patch }
      setDirty(true)
      if (timer.current) clearTimeout(timer.current)
      if (immediate) flush()
      else timer.current = setTimeout(flush, delay)
    },
    [flush, delay]
  )

  useEffect(() => flush, [flush]) // navigating away: send whatever is pending

  const saving = dirty || isPending
  useEffect(() => {
    if (!saving) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault() // browser shows "Leave site?"
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [saving])

  return { queue, flush, saving }
}
