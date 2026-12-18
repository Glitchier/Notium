import type { Metadata } from "next"
import { Suspense } from "react"
import { NotesView } from "@/components/notes/notes-view"

export const metadata: Metadata = { title: "Archive" }

export default function ArchivePage() {
  return (
    <Suspense>
      <NotesView
        view="archived"
        title="Archive"
        description="Notes you've put away. They stay searchable here."
        emptyTitle="Nothing archived"
        emptyDescription="Archive a note from its page to tidy up without deleting."
      />
    </Suspense>
  )
}
