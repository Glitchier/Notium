"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useState } from "react"
import type { Editor } from "@tiptap/react"
import {
  IconArchive,
  IconArchiveOff,
  IconArrowLeft,
  IconCheck,
  IconLoader2,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react"
import { NoteAIMenu } from "@/components/ai/note-ai-menu"
import { RelatedNotes } from "@/components/ai/related-notes"
import { Button } from "@/components/ui/button"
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
import { type Note, useNote, useTrashNote } from "@/features/notes"
import { ApiError } from "@/lib/api"
import { NoteEditor } from "./note-editor"
import { TagInput } from "./tag-input"
import { useAutosave } from "./use-autosave"
import { VersionHistory } from "./version-history"

const NO_FOLDER = "__none__"

export function NotePage({ id }: { id: string }) {
  const { data: note, isPending, error, refetch } = useNote(id)

  if (isPending) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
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
            <Link href="/">Back to notes</Link>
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
  const [tags, setTags] = useState(note.tags)
  const [folderId, setFolderId] = useState(note.folder_id)
  const [favorite, setFavorite] = useState(note.is_favorite)
  const [archived, setArchived] = useState(note.is_archived)
  const [editor, setEditor] = useState<Editor | null>(null)
  const onReady = useCallback((e: Editor) => setEditor(e), [])

  const changeTitle = (value: string) => {
    setTitle(value)
    queue({ title: value })
  }
  const changeTags = (value: string[]) => {
    setTags(value)
    queue({ tags: value }, true)
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-1">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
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
          editor={editor}
          title={title}
          onTitle={changeTitle}
          onTags={(suggested) =>
            changeTags(
              [...new Set([...tags, ...suggested])].slice(0, 20).sort()
            )
          }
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
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Move to bin"
              disabled={trash.isPending}
              onClick={() => {
                flush()
                trash.mutate(note.id, { onSuccess: () => router.push("/") })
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

      <input
        value={title}
        onChange={(e) => changeTitle(e.target.value)}
        maxLength={200}
        placeholder="Untitled"
        aria-label="Title"
        className="w-full bg-transparent text-3xl font-semibold outline-none placeholder:text-muted-foreground/50"
      />

      <div className="flex flex-wrap items-center gap-3">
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
        <TagInput tags={tags} onChange={changeTags} />
      </div>

      <NoteEditor
        initialHtml={note.content_html}
        onChange={(html) => queue({ content_html: html })}
        onReady={onReady}
      />

      <RelatedNotes noteId={note.id} />
    </div>
  )
}
