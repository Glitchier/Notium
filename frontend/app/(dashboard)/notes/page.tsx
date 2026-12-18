import type { Metadata } from "next"
import { Suspense } from "react"
import { NotesView } from "@/components/notes/notes-view"

export const metadata: Metadata = { title: "All Notes" }

export default function AllNotesPage() {
  return (
    <div className="flex flex-col gap-6">
      <Suspense>
        <NotesView
          view="all"
          title="All Notes"
          description="Browse, organize, and search everything you've written."
          emptyTitle="No notes yet"
          emptyDescription="Capture your first idea. It saves as you type."
        />
      </Suspense>
    </div>
  )
}
