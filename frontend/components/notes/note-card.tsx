"use client"

import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { IconStar, IconStarFilled } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { type Note, useToggleNote } from "@/features/notes"

// Previews show the plain-text `snippet`, never the HTML (no dangerouslySetInnerHTML anywhere).
export function NoteCard({ note, actions }: { note: Note; actions?: React.ReactNode }) {
  return (
    <Card className="relative mb-4 gap-2 break-inside-avoid transition-shadow hover:shadow-md hover:ring-2 hover:ring-primary/30">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle className="line-clamp-2 text-lg">
          {actions ? (
            note.title || "Untitled"
          ) : (
            <Link href={`/notes/${note.id}`} className="after:absolute after:inset-0">
              {note.title || "Untitled"}
            </Link>
          )}
        </CardTitle>
        {!actions && <FavoriteButton note={note} />}
      </CardHeader>
      <CardContent className="line-clamp-6 text-sm whitespace-pre-line text-muted-foreground">
        {note.snippet || "Empty note"}
      </CardContent>
      <CardFooter className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {note.tags.map((t) => (
          <Badge key={t} variant="secondary">
            #{t}
          </Badge>
        ))}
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
      aria-label={note.is_favorite ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={note.is_favorite}
      onClick={() => toggle.mutate({ id: note.id, patch: { is_favorite: !note.is_favorite } })}
    >
      {note.is_favorite ? <IconStarFilled className="text-amber-400" /> : <IconStar />}
    </Button>
  )
}
