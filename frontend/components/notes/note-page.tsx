"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useRef, useState } from "react"
import { toast } from "sonner"
import type { Editor } from "@tiptap/react"
import {
  IconArchive,
  IconArchiveOff,
  IconArrowLeft,
  IconCheck,
  IconDots,
  IconListCheck,
  IconPhoto,
  IconSquare,
  IconLoader2,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react"
import { NoteAIMenu } from "@/components/ai/note-ai-menu"
import { RelatedNotes } from "@/components/ai/related-notes"
import { Button } from "@/components/ui/button"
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
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useFolders } from "@/features/folders"
import {
  type ListItem,
  type Note,
  useNote,
  useTrashNote,
} from "@/features/notes"
import { ApiError } from "@/lib/api"
import { uploadImage } from "@/lib/upload-image"
import { ChecklistEditor } from "./checklist-editor"
import { NoteEditor } from "./note-editor"
import { NoteImages } from "./note-images"
import { useAutosave } from "./use-autosave"
import { VersionHistory } from "./version-history"

const NO_FOLDER = "__none__"
const MAX_IMAGES = 10 // the server's limit

export function NotePage({ id }: { id: string }) {
  const { data: note, isPending, error, refetch } = useNote(id)

  if (isPending) {
    return (
      <div className="flex w-full flex-col gap-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-12" />
        <Skeleton className="h-[50vh]" />
      </div>
    )
  }

  if (error) {
    const missing = error instanceof ApiError && error.status === 404
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>
            {missing ? "Note not found" : "Couldn't load this note"}
          </EmptyTitle>
          <EmptyDescription>
            {missing
              ? "It may have been deleted, or the link is wrong."
              : error.message}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="flex-row justify-center">
          {!missing && (
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          )}
          <Button asChild>
            <Link href="/notes">Back to notes</Link>
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  // The key remounts the editor only when the server copy really changes (a version restore).
  return <NoteScreen key={`${note.id}:${note.updated_at}`} note={note} />
}

function NoteScreen({ note }: { note: Note }) {
  const router = useRouter()
  const { queue, flush, saving } = useAutosave(note.id)
  const { data: folders } = useFolders()
  const trash = useTrashNote()

  // While a note is open, this component is the source of truth (the server copy lags behind).
  const [title, setTitle] = useState(note.title)
  const [folderId, setFolderId] = useState(note.folder_id)
  const [favorite, setFavorite] = useState(note.is_favorite)
  const [archived, setArchived] = useState(note.is_archived)
  const [editor, setEditor] = useState<Editor | null>(null)
  const onReady = useCallback((e: Editor) => setEditor(e), [])
  // The body: a text note OR a checklist (Google Keep's model), plus pictures above it.
  const kind = note.kind
  const [items, setItems] = useState<ListItem[]>(note.items)
  const [images, setImages] = useState(note.images)
  const [uploading, setUploading] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const checkedCount = items.filter((i) => i.checked).length

  const changeItems = (next: ListItem[]) => {
    setItems(next)
    queue({ items: next })
  }
  const changeImages = (next: string[]) => {
    setImages(next)
    queue({ images: next }, true)
  }
  const addPicture = async (file: File | undefined) => {
    if (picker.current) picker.current.value = ""
    if (!file) return
    setUploading(true)
    try {
      changeImages([...images, await uploadImage(file)])
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const changeTitle = (value: string) => {
    setTitle(value)
    queue({ title: value })
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/notes">
            <IconArrowLeft />
            Notes
          </Link>
        </Button>
        <span
          className="mr-auto ml-2 flex items-center gap-1 text-xs text-muted-foreground"
          aria-live="polite"
        >
          {saving ? (
            <>
              <IconLoader2 className="size-3 animate-spin" /> Saving…
            </>
          ) : (
            <>
              <IconCheck className="size-3" /> Saved
            </>
          )}
        </span>

        <NoteAIMenu
          editor={kind === "text" ? editor : null}
          plainText={
            kind === "checklist"
              ? () =>
                  items
                    .map((i) => `${i.checked ? "☑" : "☐"} ${i.text}`)
                    .join("\n")
              : undefined
          }
          title={title}
          onTitle={changeTitle}
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Add picture"
              disabled={uploading || images.length >= MAX_IMAGES}
              onClick={() => picker.current?.click()}
            >
              {uploading ? (
                <IconLoader2 className="animate-spin" />
              ) : (
                <IconPhoto />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {images.length >= MAX_IMAGES ? "Up to 10 pictures" : "Add picture"}
          </TooltipContent>
        </Tooltip>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => addPicture(e.target.files?.[0])}
        />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={
                favorite ? "Remove from favorites" : "Add to favorites"
              }
              aria-pressed={favorite}
              onClick={() => {
                setFavorite(!favorite)
                queue({ is_favorite: !favorite }, true)
              }}
            >
              {favorite ? (
                <IconStarFilled className="text-amber-400" />
              ) : (
                <IconStar />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            {favorite ? "Remove from favorites" : "Add to favorites"}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={archived ? "Unarchive" : "Archive"}
              aria-pressed={archived}
              onClick={() => {
                setArchived(!archived)
                queue({ is_archived: !archived }, true)
              }}
            >
              {archived ? <IconArchiveOff /> : <IconArchive />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{archived ? "Unarchive" : "Archive"}</TooltipContent>
        </Tooltip>
        <VersionHistory noteId={note.id} beforeRestore={flush} />
        {kind === "checklist" && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label="More">
                    <IconDots />
                  </Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>More</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                disabled={checkedCount === 0}
                onSelect={() =>
                  changeItems(items.map((i) => ({ ...i, checked: false })))
                }
              >
                <IconSquare /> Uncheck all
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                disabled={checkedCount === 0}
                onSelect={() => changeItems(items.filter((i) => !i.checked))}
              >
                <IconTrash /> Delete checked items
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Move to bin"
              disabled={trash.isPending}
              onClick={() => {
                flush()
                trash.mutate(note.id, { onSuccess: () => router.push("/notes") })
              }}
            >
              <IconTrash />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Move to bin</TooltipContent>
        </Tooltip>
      </div>

      {archived && (
        <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          This note is archived. It&apos;s hidden from All Notes but still
          searchable in Archive.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          value={title}
          onChange={(e) => changeTitle(e.target.value)}
          maxLength={200}
          placeholder="Untitled"
          aria-label="Title"
          className="w-full max-w-lg bg-transparent text-3xl font-semibold outline-none placeholder:text-muted-foreground/50"
        />
        <Select
          value={folderId ?? NO_FOLDER}
          onValueChange={(v) => {
            const next = v === NO_FOLDER ? null : v
            setFolderId(next)
            queue({ folder_id: next }, true)
          }}
        >
          <SelectTrigger size="sm" className="w-44" aria-label="Folder">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_FOLDER}>No folder</SelectItem>
            {folders?.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <NoteImages
        images={images}
        onRemove={(src) => changeImages(images.filter((i) => i !== src))}
      />

      {kind === "checklist" ? (
        // The same bordered box as the text editor, with a header row instead of formatting buttons.
        <section
          aria-label="Checklist"
          className="overflow-clip rounded-xl border bg-card shadow-xs"
        >
          <div className="flex h-11 items-center gap-2 border-b bg-muted/40 px-4 text-sm font-medium">
            <IconListCheck className="size-4 text-muted-foreground" />
            Checklist
            {items.length > 0 && (
              <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums">
                {checkedCount} of {items.length} done
              </span>
            )}
          </div>
          <div className="min-h-[45vh] px-3 py-3">
            <ChecklistEditor
              items={items}
              onChange={changeItems}
              autoFocus={items.every((i) => !i.text)}
            />
          </div>
        </section>
      ) : (
        <NoteEditor
          initialHtml={note.content_html}
          onChange={(next) => queue({ content_html: next })}
          onReady={onReady}
        />
      )}

      <RelatedNotes noteId={note.id} />
    </div>
  )
}
