"use client"

import { format } from "date-fns"
import { IconHistory } from "@tabler/icons-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useRestoreVersion, useVersions } from "@/features/notes"

export function VersionHistory({
  noteId,
  beforeRestore,
}: {
  noteId: string
  beforeRestore: () => void
}) {
  const [open, setOpen] = useState(false)
  const { data: versions, isPending, error } = useVersions(noteId, open) // fetch only when opened
  const restore = useRestoreVersion(noteId)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Version history">
              <IconHistory />
            </Button>
          </SheetTrigger>
        </TooltipTrigger>
        <TooltipContent>Version history</TooltipContent>
      </Tooltip>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Version history</SheetTitle>
          <SheetDescription>
            Saved at most every 10 minutes while you edit, kept for 90 days.
            Restoring saves the current text as a version too.
          </SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2 overflow-y-auto px-4 pb-4">
          {isPending ? (
            Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-20" />
            ))
          ) : error ? (
            <p className="text-sm text-destructive">{error.message}</p>
          ) : versions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No earlier versions yet. Keep writing; one is saved every 10
              minutes.
            </p>
          ) : (
            versions.map((v) => (
              <div
                key={v.id}
                className="flex flex-col gap-1 rounded-lg border p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium">
                    {format(new Date(v.created_at), "PPp")}
                  </span>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={restore.isPending}
                    onClick={() => {
                      beforeRestore() // save what's typed first, so restoring can't lose it
                      restore.mutate(v.id, { onSuccess: () => setOpen(false) })
                    }}
                  >
                    Restore
                  </Button>
                </div>
                <p className="truncate text-xs font-medium">
                  {v.title || "Untitled"}
                </p>
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {v.snippet}
                </p>
              </div>
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
