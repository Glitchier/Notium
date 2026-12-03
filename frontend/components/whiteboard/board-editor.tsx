"use client"

import "@excalidraw/excalidraw/index.css"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { useTheme } from "next-themes"
import {
  IconArrowLeft,
  IconCheck,
  IconLoader2,
  IconMaximize,
  IconMinimize,
} from "@tabler/icons-react"
import type { ExcalidrawInitialDataState } from "@excalidraw/excalidraw/types"
import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { type Board, useBoard, useUpdateBoard } from "@/features/boards"
import { makePreview } from "./preview"

// Excalidraw touches `window` as soon as it loads, so it only ever runs in the browser.
const Excalidraw = dynamic(
  async () => (await import("@excalidraw/excalidraw")).Excalidraw,
  {
    ssr: false,
    loading: () => <Skeleton className="size-full rounded-none" />,
  }
)

const SAVE_DELAY = 1000

type Scene = {
  elements: readonly OrderedExcalidrawElement[]
  background: string
}

// Changes whenever a shape is added, edited or removed, but not when you just pan or zoom.
const sceneKey = ({ elements, background }: Scene) =>
  `${elements.length}:${elements.reduce((sum, e) => sum + e.version, 0)}:${background}`

export function BoardEditor({ id }: { id: string }) {
  const { data: board, isPending, error } = useBoard(id)

  if (isPending)
    return <Skeleton className="h-[calc(100svh-7rem)] min-h-96 rounded-xl" />
  if (error)
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Couldn&apos;t open this board</EmptyTitle>
          <EmptyDescription>{error.message}</EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href="/whiteboard">Back to boards</Link>
        </Button>
      </Empty>
    )
  // key: opening another board starts a fresh editor instead of mixing two scenes
  return <Editor key={board.id} board={board} />
}

function Editor({ board }: { board: Board }) {
  const { resolvedTheme } = useTheme()
  const update = useUpdateBoard(board.id, { quiet: true })
  const [title, setTitle] = useState(board.title)
  const [dirty, setDirty] = useState(false)
  const pending = useRef<Scene | null>(null)
  const lastKey = useRef<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Read once, on mount: later saves must not reload the canvas under your pen.
  const [initialData] = useState<ExcalidrawInitialDataState>(() => ({
    elements:
      board.elements as unknown as ExcalidrawInitialDataState["elements"],
    appState: board.background ? { viewBackgroundColor: board.background } : {},
    scrollToContent: true,
  }))

  const { mutate } = update
  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
    const scene = pending.current
    if (!scene) return
    pending.current = null
    setDirty(false)
    makePreview(scene.elements)
      .catch(() => "")
      .then((preview_svg) =>
        mutate({
          elements: scene.elements.filter(
            (e) => !e.isDeleted
          ) as unknown as Board["elements"],
          background: scene.background,
          preview_svg,
        })
      )
  }, [mutate])

  const onChange = useCallback(
    (
      elements: readonly OrderedExcalidrawElement[],
      appState: { viewBackgroundColor: string }
    ) => {
      const scene = { elements, background: appState.viewBackgroundColor }
      const key = sceneKey(scene)
      if (lastKey.current === null || key === lastKey.current) {
        lastKey.current = key // first call is just the board loading; later equal keys are pans/zooms
        return
      }
      lastKey.current = key
      pending.current = scene
      setDirty(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(flush, SAVE_DELAY)
    },
    [flush]
  )

  useEffect(() => flush, [flush]) // leaving the page: save what's pending

  const saving = dirty || update.isPending
  useEffect(() => {
    if (!saving) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [saving])

  const saveTitle = () => {
    const next = title.trim()
    if (next !== board.title) mutate({ title: next })
  }

  // Browser full screen on the whole editor (title bar included). Esc leaves it too.
  const root = useRef<HTMLDivElement>(null)
  const [fullscreen, setFullscreen] = useState(false)
  useEffect(() => {
    const sync = () =>
      setFullscreen(document.fullscreenElement === root.current)
    document.addEventListener("fullscreenchange", sync)
    return () => document.removeEventListener("fullscreenchange", sync)
  }, [])
  const toggleFullscreen = () =>
    (fullscreen
      ? document.exitFullscreen()
      : root.current?.requestFullscreen()
    )?.catch(() => {})

  return (
    <div
      ref={root}
      className="flex h-[calc(100svh-7rem)] min-h-96 flex-col gap-3 [&:fullscreen]:h-svh [&:fullscreen]:bg-background [&:fullscreen]:p-3"
    >
      <div className="flex items-center gap-2">
        <Button
          asChild
          variant="ghost"
          size="icon-sm"
          aria-label="Back to boards"
        >
          <Link href="/whiteboard">
            <IconArrowLeft />
          </Link>
        </Button>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={saveTitle}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          maxLength={200}
          placeholder="Untitled board"
          aria-label="Board name"
          className="h-8 max-w-sm border-transparent bg-transparent px-2 text-base font-semibold shadow-none hover:border-input focus-visible:border-input dark:bg-transparent"
        />
        <span
          className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          {saving ? (
            <>
              <IconLoader2 className="size-3.5 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <IconCheck className="size-3.5" /> Saved
            </>
          )}
        </span>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={toggleFullscreen}
          aria-label={fullscreen ? "Exit full screen" : "Full screen"}
          title={fullscreen ? "Exit full screen (Esc)" : "Full screen"}
        >
          {fullscreen ? <IconMinimize /> : <IconMaximize />}
        </Button>
      </div>

      <div className="relative flex-1 overflow-hidden rounded-xl border">
        <Excalidraw
          initialData={initialData}
          onChange={onChange}
          theme={resolvedTheme === "dark" ? "dark" : "light"}
          name={title || "Untitled board"}
          // Images are off: they'd be stored in the database and fill the free tier quickly.
          UIOptions={{ tools: { image: false } }}
        />
      </div>
    </div>
  )
}
