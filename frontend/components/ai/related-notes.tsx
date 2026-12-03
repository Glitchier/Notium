"use client"

import Link from "next/link"
import { IconLink } from "@tabler/icons-react"
import { useRelatedNotes } from "@/features/ai"

// Costs zero AI calls: the backend reuses this note's stored vector. Hidden when empty or unavailable.
export function RelatedNotes({ noteId }: { noteId: string }) {
  const { data } = useRelatedNotes(noteId)
  if (!data?.length) return null

  return (
    <section className="mt-8 border-t pt-4">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <IconLink className="size-4" /> Related notes
      </h2>
      <ul className="flex flex-wrap gap-2">
        {data.map((n) => (
          <li key={n.id}>
            <Link
              href={`/notes/${n.id}`}
              className="inline-block rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
            >
              {n.title || "Untitled"}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
