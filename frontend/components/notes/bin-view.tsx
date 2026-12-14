"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { type Note, useDeleteForever, useRestoreNote } from "@/features/notes"
import { NotesView } from "./notes-view"

export function BinView() {
  return (
    <NotesView
      view="trash"
      title="Bin"
      description="Deleted notes are removed for good after 30 days."
      emptyTitle="The bin is empty"
      emptyDescription="Deleted notes wait here for 30 days before they're gone."
      renderActions={(note) => <BinActions note={note} />}
    />
  )
}

function BinActions({ note }: { note: Note }) {
  const restore = useRestoreNote()
  const remove = useDeleteForever()

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        disabled={restore.isPending}
        onClick={() => restore.mutate(note.id)}
      >
        Restore
      </Button>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button size="sm" variant="destructive">
            Delete forever
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete “{note.title || "Untitled"}” forever?
            </AlertDialogTitle>
            <AlertDialogDescription>
              The note and its version history are deleted. This can&apos;t be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => remove.mutate(note.id)}
            >
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
