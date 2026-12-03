"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { formatDistanceToNow } from "date-fns"
import {
  IconLayoutGrid,
  IconList,
  IconNotebook,
  IconPlus,
  IconSparkles,
} from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { useFolders } from "@/features/folders"
import {
  type Note,
  PAGE_SIZE,
  type Sort,
  type View,
  useCreateNote,
  useNotes,
  useTags,
} from "@/features/notes"
import { ListPagination } from "@/components/list-pagination"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { FavoriteButton, NoteCard } from "./note-card"

const ALL = "__all__" // Radix Select can't use "" as an item value

type Props = {
  view: View
  title: string
  description: string
  emptyTitle: string
  emptyDescription: string
  // Per-note buttons (the Bin uses Restore / Delete forever). Without it, cards link to the editor.
  renderActions?: (note: Note) => React.ReactNode
}

export function NotesView({
  view,
  title,
  description,
  emptyTitle,
  emptyDescription,
  renderActions,
}: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()

  // Filters live in the URL: Back, Refresh and shared links all keep them.
  const q = params.get("q") ?? ""
  const tag = params.get("tag") ?? undefined
  const folderId = params.get("folder_id") ?? undefined
  const sort = (params.get("sort") as Sort | null) ?? "updated"
  const page = Number(params.get("page") ?? 1)
  const semantic = params.get("semantic") === "true"

  const setParams = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    if (!("page" in changes)) next.delete("page") // any filter change goes back to page 1
    const s = next.toString()
    router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false })
  }

  // The box updates instantly; the URL (and so the request) only after typing pauses.
  const [text, setText] = useState(q)
  const debounced = useDebouncedValue(text, 300)
  useEffect(() => {
    if (debounced !== q)
      setParams({ q: debounced || undefined, semantic: undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to the debounced text
  }, [debounced])

  const [layout, setLayout] = useState<"grid" | "list">("grid")
  const { data, isPending, isPlaceholderData, error, refetch } = useNotes({
    view,
    q: q || undefined,
    tag,
    folder_id: folderId,
    sort,
    page,
    semantic: semantic || undefined,
  })
  const { data: folders } = useFolders()
  const { data: tags } = useTags()
  const createNote = useCreateNote()

  const newNote = () =>
    createNote.mutate(
      { title: "", content_html: "", folder_id: folderId ?? null },
      { onSuccess: (note) => router.push(`/notes/${note.id}`) }
    )

  const filtered = Boolean(q || tag || folderId)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {view === "all" && (
          <Button onClick={newNote} disabled={createNote.isPending}>
            <IconPlus />
            New note
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-sm">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            // Typing = cheap keyword search. Enter = hybrid search by meaning (1 AI call).
            onKeyDown={(e) => {
              if (e.key === "Enter" && text.trim())
                setParams({ q: text.trim(), semantic: "true" })
            }}
            placeholder="Search… (Enter to search by meaning)"
            aria-label="Search notes"
          />
          {semantic && (
            <Badge variant="secondary" className="absolute top-2 right-2">
              <IconSparkles /> by meaning
            </Badge>
          )}
        </div>

        <Select
          value={folderId ?? ALL}
          onValueChange={(v) =>
            setParams({ folder_id: v === ALL ? undefined : v })
          }
        >
          <SelectTrigger className="w-40" aria-label="Filter by folder">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All folders</SelectItem>
            {folders?.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={tag ?? ALL}
          onValueChange={(v) => setParams({ tag: v === ALL ? undefined : v })}
        >
          <SelectTrigger className="w-36" aria-label="Filter by tag">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All tags</SelectItem>
            {tags?.map((t) => (
              <SelectItem key={t} value={t}>
                #{t}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={sort}
          onValueChange={(v) =>
            setParams({ sort: v === "updated" ? undefined : v })
          }
        >
          <SelectTrigger className="w-40" aria-label="Sort notes">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="updated">Last edited</SelectItem>
            <SelectItem value="created">Newest first</SelectItem>
            <SelectItem value="title">Title A–Z</SelectItem>
          </SelectContent>
        </Select>

        <ToggleGroup
          type="single"
          variant="outline"
          value={layout}
          onValueChange={(v) => v && setLayout(v as "grid" | "list")}
          className="ml-auto"
        >
          <ToggleGroupItem value="grid" aria-label="Grid view">
            <IconLayoutGrid />
          </ToggleGroupItem>
          <ToggleGroupItem value="list" aria-label="List view">
            <IconList />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {isPending ? (
        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="mb-4 h-40" />
          ))}
        </div>
      ) : error ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Couldn&apos;t load notes</EmptyTitle>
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
              <IconNotebook />
            </EmptyMedia>
            <EmptyTitle>
              {filtered ? "No matching notes" : emptyTitle}
            </EmptyTitle>
            <EmptyDescription>
              {filtered
                ? "Try a different search or clear the filters."
                : emptyDescription}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {filtered ? (
              <Button
                variant="outline"
                onClick={() => {
                  setText("")
                  setParams({
                    q: undefined,
                    tag: undefined,
                    folder_id: undefined,
                    semantic: undefined,
                  })
                }}
              >
                Clear filters
              </Button>
            ) : (
              view === "all" && (
                <Button onClick={newNote} disabled={createNote.isPending}>
                  <IconPlus />
                  Write your first note
                </Button>
              )
            )}
          </EmptyContent>
        </Empty>
      ) : (
        <div
          className={
            isPlaceholderData ? "opacity-60 transition-opacity" : undefined
          }
        >
          {layout === "grid" ? (
            <div className="columns-1 gap-4 sm:columns-2 lg:columns-3 xl:columns-4">
              {data.items.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  actions={renderActions?.(note)}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Title</TableHead>
                    <TableHead className="hidden md:table-cell">
                      Preview
                    </TableHead>
                    <TableHead className="hidden sm:table-cell">
                      Edited
                    </TableHead>
                    <TableHead className="w-0" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((note) => (
                    <TableRow key={note.id}>
                      <TableCell className="font-medium">
                        {renderActions ? (
                          note.title || "Untitled"
                        ) : (
                          <Link
                            href={`/notes/${note.id}`}
                            className="hover:underline"
                          >
                            {note.title || "Untitled"}
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="hidden max-w-md truncate text-muted-foreground md:table-cell">
                        {note.snippet}
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground sm:table-cell">
                        {formatDistanceToNow(new Date(note.updated_at), {
                          addSuffix: true,
                        })}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          {renderActions ? (
                            renderActions(note)
                          ) : (
                            <FavoriteButton note={note} />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <ListPagination total={data.total} pageSize={PAGE_SIZE} />
        </div>
      )}
    </div>
  )
}
