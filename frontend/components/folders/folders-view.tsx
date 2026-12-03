"use client"

import Link from "next/link"
import { useState } from "react"
import { IconFolder, IconFolderPlus, IconPencil, IconTrash } from "@tabler/icons-react"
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
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  type Folder,
  useCreateFolder,
  useDeleteFolder,
  useFolders,
  useRenameFolder,
} from "@/features/folders"

export function FoldersView() {
  const { data: folders, isPending, error, refetch } = useFolders()
  const create = useCreateFolder()
  const [name, setName] = useState("")

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (trimmed) create.mutate(trimmed, { onSuccess: () => setName("") })
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Folders</h1>
        <p className="text-sm text-muted-foreground">
          Group notes by project or topic. Deleting a folder keeps its notes.
        </p>
      </div>

      <form onSubmit={submit} className="flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New folder name"
          maxLength={60}
          aria-label="New folder name"
        />
        <Button type="submit" disabled={!name.trim() || create.isPending}>
          <IconFolderPlus />
          Create
        </Button>
      </form>

      {isPending ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : error ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Couldn&apos;t load folders</EmptyTitle>
            <EmptyDescription>{error.message}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : folders.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconFolder />
            </EmptyMedia>
            <EmptyTitle>No folders yet</EmptyTitle>
            <EmptyDescription>Create one above, then file notes into it from the note page.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col gap-2">
          {folders.map((f) => (
            <FolderRow key={f.id} folder={f} />
          ))}
        </ul>
      )}
    </div>
  )
}

function FolderRow({ folder }: { folder: Folder }) {
  const rename = useRenameFolder()
  const remove = useDeleteFolder()
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(folder.name)

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed || trimmed === folder.name) return setEditing(false)
    rename.mutate({ id: folder.id, name: trimmed }, { onSuccess: () => setEditing(false) })
  }

  return (
    <li className="flex items-center gap-3 rounded-lg border p-3">
      <IconFolder className="size-5 text-muted-foreground" />
      {editing ? (
        <form onSubmit={save} className="flex flex-1 gap-2">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            autoFocus
            aria-label="Folder name"
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
          />
          <Button type="submit" size="sm" disabled={rename.isPending}>
            Save
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <>
          <Link href={`/?folder_id=${folder.id}`} className="flex-1 font-medium hover:underline">
            {folder.name}
          </Link>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={`Rename ${folder.name}`}
            onClick={() => {
              setName(folder.name)
              setEditing(true)
            }}
          >
            <IconPencil />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon-sm" variant="ghost" aria-label={`Delete ${folder.name}`}>
                <IconTrash />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete “{folder.name}”?</AlertDialogTitle>
                <AlertDialogDescription>
                  Its notes aren&apos;t deleted. They move to All Notes.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={() => remove.mutate(folder.id)}>
                  Delete folder
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </li>
  )
}
