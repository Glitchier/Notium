import { Suspense } from "react"
import { NotesView } from "@/components/notes/notes-view"

export default function FavoritesPage() {
  return (
    <Suspense>
      <NotesView
        view="favorites"
        title="Favorites"
        description="Notes you've starred."
        emptyTitle="No favorites yet"
        emptyDescription="Star a note to keep it here."
      />
    </Suspense>
  )
}
