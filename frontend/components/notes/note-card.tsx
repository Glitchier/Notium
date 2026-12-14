"use client"

import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { IconSquare, IconStar, IconStarFilled } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { type Note, useToggleNote } from "@/features/notes"

// Previews show the plain-text `snippet`, never the HTML (no dangerouslySetInnerHTML anywhere).
export function NoteCard({
  note,
  actions,
}: {
  note: Note
  actions?: React.ReactNode
}) {
  return (
    <Card className="relative mb-4 break-inside-avoid gap-2 transition-shadow hover:shadow-md hover:ring-2 hover:ring-primary/30">
      {note.cover && (
        // eslint-disable-next-line @next/next/no-img-element -- a private /files picture, served with the login cookie
        <img
          src={note.cover}
          alt=""
          loading="lazy"
          className="max-h-64 w-full object-cover"
        />
      )}
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle className="line-clamp-2 text-lg">
          {actions ? (
            note.title || "Untitled"
          ) : (
            <Link
              href={`/notes/${note.id}`}
              className="after:absolute after:inset-0"
            >
              {note.title || "Untitled"}
            </Link>
          )}
        </CardTitle>
        {!actions && <FavoriteButton note={note} />}
      </CardHeader>
      {note.kind === "checklist" ? (
        <CardContent className="text-sm text-muted-foreground">
          <ChecklistPreview note={note} />
        </CardContent>
      ) : (
        <CardContent className="line-clamp-6 text-sm whitespace-pre-line text-muted-foreground">
          {note.snippet || (note.cover ? "" : "Empty note")}
        </CardContent>
      )}
      <CardFooter className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="ml-auto">
          {formatDistanceToNow(new Date(note.updated_at), { addSuffix: true })}
        </span>
      </CardFooter>
      {actions && <CardFooter className="gap-2">{actions}</CardFooter>}
    </Card>
  )
}

export function FavoriteButton({ note }: { note: Note }) {
  const toggle = useToggleNote()
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      // relative z-10: sits above the card-wide link
      className="relative z-10 shrink-0"
      aria-label={
        note.is_favorite ? "Remove from favorites" : "Add to favorites"
      }
      aria-pressed={note.is_favorite}
      onClick={() =>
        toggle.mutate({
          id: note.id,
          patch: { is_favorite: !note.is_favorite },
        })
      }
    >
      {note.is_favorite ? (
        <IconStarFilled className="text-amber-400" />
      ) : (
        <IconStar />
      )}
    </Button>
  )
}

// Like a Keep card: the open items with empty boxes, then how many are already done.
function ChecklistPreview({ note }: { note: Note }) {
  const open = note.items.filter((i) => !i.checked && i.text)
  const done = note.items.filter((i) => i.checked).length
  if (open.length === 0 && done === 0) return <>Empty list</>
  return (
    <>
      <ul className="flex flex-col gap-1">
        {open.slice(0, 8).map((i) => (
          <li
            key={i.id}
            className={i.indent ? "flex gap-2 pl-5" : "flex gap-2"}
          >
            <IconSquare className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="line-clamp-2">{i.text}</span>
          </li>
        ))}
      </ul>
      {open.length > 8 && <p className="mt-1">…</p>}
      {done > 0 && (
        <p className="mt-2 text-xs">
          + {done} checked {done === 1 ? "item" : "items"}
        </p>
      )}
    </>
  )
}
