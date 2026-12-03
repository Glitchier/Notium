"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import {
  IconDots,
  IconPencil,
  IconPlus,
  IconTrash,
  IconVectorBezier2,
} from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ListPagination, usePageParam } from "@/components/list-pagination"
import {
  BOARD_PAGE_SIZE,
  type BoardSummary,
  useBoard,
  useBoards,
  useCreateBoard,
  useDeleteBoard,
  usePrefetchBoard,
  useUpdateBoard,
} from "@/features/boards"
import { makePreview } from "./preview"

// An <img> never runs scripts inside an SVG, so the stored thumbnail is safe to show this way.
const svgSrc = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

export function BoardsView() {
  const router = useRouter()
  const { data, isPending, error, refetch } = useBoards(usePageParam())
  const boards = data?.items ?? []
  const create = useCreateBoard()
  const prefetch = usePrefetchBoard()
  const [renaming, setRenaming] = useState<BoardSummary | null>(null)
  const [deleting, setDeleting] = useState<BoardSummary | null>(null)

  const newBoard = () =>
    create.mutate("", {
      onSuccess: (board) => router.push(`/whiteboard/${board.id}`),
    })

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Whiteboard</h1>
          <p className="text-sm text-muted-foreground">
            Sketch diagrams, flows and ideas. Boards save as you draw.
          </p>
        </div>
        <Button onClick={newBoard} disabled={create.isPending}>
          <IconPlus />
          New board
        </Button>
      </div>

      {isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Couldn&apos;t load boards</EmptyTitle>
            <EmptyDescription>{error.message}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : data.total === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconVectorBezier2 />
            </EmptyMedia>
            <EmptyTitle>No boards yet</EmptyTitle>
            <EmptyDescription>
              Draw boxes, arrows and sticky ideas on an endless canvas.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={newBoard} disabled={create.isPending}>
              <IconPlus />
              Create your first board
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {boards.map((board) => (
              <div
                key={board.id}
                className="group relative overflow-hidden rounded-xl border bg-card transition-all hover:-translate-y-0.5 hover:shadow-md motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                <Link
                  href={`/whiteboard/${board.id}`}
                  className="block focus-visible:outline-none"
                  onPointerEnter={() => prefetch(board.id)}
                  onPointerDown={() => prefetch(board.id)}
                  onFocus={() => prefetch(board.id)}
                >
                  <div className="flex aspect-[16/10] items-center justify-center border-b bg-muted/40 p-4">
                    <BoardThumb board={board} />
                  </div>
                  <div className="px-4 py-3 pr-12">
                    <p className="truncate font-medium">
                      {board.title || "Untitled board"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Edited{" "}
                      {formatDistanceToNow(new Date(board.updated_at), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="absolute right-2 bottom-3"
                      aria-label={`Options for ${board.title || "Untitled board"}`}
                    >
                      <IconDots />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => setRenaming(board)}>
                      <IconPencil /> Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDeleting(board)}
                    >
                      <IconTrash /> Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            ))}
          </div>
          <ListPagination total={data.total} pageSize={BOARD_PAGE_SIZE} />
        </div>
      )}

      {renaming && (
        <RenameDialog board={renaming} onClose={() => setRenaming(null)} />
      )}
      <DeleteDialog board={deleting} onClose={() => setDeleting(null)} />
    </div>
  )
}

function PreviewImage({ svg }: { svg: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a data: URL, nothing to optimize
    <img
      src={svgSrc(svg)}
      alt=""
      className="max-h-full max-w-full animate-in object-contain duration-300 fade-in dark:hue-rotate-180 dark:invert"
    />
  )
}

function BoardThumb({ board }: { board: BoardSummary }) {
  if (board.preview_svg) return <PreviewImage svg={board.preview_svg} />
  if (board.element_count > 0) return <MissingThumb id={board.id} />
  return <IconVectorBezier2 className="size-8 text-muted-foreground/50" />
}

// A board with drawings but no thumbnail (e.g. demo data): draw one here, once, and save it.
function MissingThumb({ id }: { id: string }) {
  const { data } = useBoard(id)
  const { mutate } = useUpdateBoard(id, { quiet: true })
  const [svg, setSvg] = useState("")
  const started = useRef(false)

  useEffect(() => {
    if (!data || started.current) return
    started.current = true
    makePreview(data.elements)
      .then((preview) => {
        if (!preview) return
        setSvg(preview)
        mutate({ preview_svg: preview })
      })
      .catch(() => {}) // no thumbnail is fine; the board itself still opens
  }, [data, mutate])

  return svg ? <PreviewImage svg={svg} /> : <Skeleton className="size-full" />
}

function RenameDialog({
  board,
  onClose,
}: {
  board: BoardSummary
  onClose: () => void
}) {
  const update = useUpdateBoard(board.id)
  const [title, setTitle] = useState(board.title)
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    update.mutate({ title: title.trim() }, { onSuccess: onClose })
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>Rename board</DialogTitle>
          </DialogHeader>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Untitled board"
            aria-label="Board name"
            autoFocus
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={update.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDialog({
  board,
  onClose,
}: {
  board: BoardSummary | null
  onClose: () => void
}) {
  const remove = useDeleteBoard()
  return (
    <AlertDialog
      open={board !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            Delete “{board?.title || "Untitled board"}”?
          </AlertDialogTitle>
          <AlertDialogDescription>
            The board and everything drawn on it is deleted for good. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() =>
              board && remove.mutate(board.id, { onSuccess: onClose })
            }
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
