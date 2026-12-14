"use client"

import { useRouter } from "next/navigation"
import { useRef, useState } from "react"
import { toast } from "sonner"
import {
  IconAlignLeft,
  IconListCheck,
  IconLoader2,
  IconPhoto,
  IconVectorBezier2,
} from "@tabler/icons-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useCreateBoard } from "@/features/boards"
import { type Note, useCreateNote } from "@/features/notes"
import { uploadImage } from "@/lib/upload-image"
import { newItem } from "./checklist-editor"

type Kind = "text" | "checklist" | "drawing" | "image"

const KINDS: {
  kind: Kind
  label: string
  hint: string
  icon: typeof IconAlignLeft
}[] = [
  { kind: "text", label: "Text", hint: "Write freely", icon: IconAlignLeft },
  {
    kind: "checklist",
    label: "Checklist",
    hint: "Tick things off",
    icon: IconListCheck,
  },
  {
    kind: "drawing",
    label: "Drawing",
    hint: "Sketch on a board",
    icon: IconVectorBezier2,
  },
  {
    kind: "image",
    label: "Picture",
    hint: "Start from a photo",
    icon: IconPhoto,
  },
]

export function NewNoteDialog({
  open,
  onOpenChange,
  folderId,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  folderId?: string
}) {
  const router = useRouter()
  const createNote = useCreateNote()
  const createBoard = useCreateBoard()
  const picker = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<Kind | null>(null)

  // Close the dialog, then open the new note. Its data is already cached (useCreateNote),
  // so the note page shows it straight away instead of loading it again.
  const done = (href: string) => {
    setBusy(null)
    onOpenChange(false)
    router.push(href)
  }

  const openNote = (
    busyWith: Kind,
    body: Partial<Pick<Note, "kind" | "items" | "images">>
  ) => {
    setBusy(busyWith)
    createNote.mutate(
      { title: "", folder_id: folderId ?? null, ...body },
      {
        onSuccess: (note) => done(`/notes/${note.id}`),
        onError: () => setBusy(null),
      }
    )
  }

  const choose = (kind: Kind) => {
    if (kind === "text") openNote(kind, { kind: "text" })
    // A real checklist note (its own editor), starting with one empty item to type into.
    if (kind === "checklist")
      openNote(kind, { kind: "checklist", items: [newItem()] })
    if (kind === "image") picker.current?.click() // must happen inside the click, or browsers block it
    if (kind === "drawing") {
      setBusy(kind)
      createBoard.mutate("", {
        onSuccess: (board) => done(`/whiteboard/${board.id}`),
        onError: () => setBusy(null),
      })
    }
  }

  const pictureChosen = async (file: File | undefined) => {
    if (picker.current) picker.current.value = ""
    if (!file) return
    setBusy("image")
    try {
      const src = await uploadImage(file)
      // Like Keep: the picture is attached above the note's text.
      openNote("image", { kind: "text", images: [src] })
    } catch (e) {
      toast.error((e as Error).message)
      setBusy(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>What kind of note?</DialogTitle>
          <DialogDescription>
            You can add pictures to any note.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-3">
          {KINDS.map(({ kind, label, hint, icon: Icon }) => (
            <button
              key={kind}
              type="button"
              disabled={busy !== null}
              onClick={() => choose(kind)}
              className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center transition-colors outline-none hover:border-primary/50 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                {busy === kind ? (
                  <IconLoader2 className="size-5 animate-spin" />
                ) : (
                  <Icon className="size-5" />
                )}
              </span>
              <span className="text-sm font-medium">{label}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
        <input
          ref={picker}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => pictureChosen(e.target.files?.[0])}
        />
      </DialogContent>
    </Dialog>
  )
}
