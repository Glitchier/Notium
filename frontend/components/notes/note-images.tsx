"use client"

import { IconX } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// A note's pictures sit above its text or list, like Google Keep. Click one to see it full size.
export function NoteImages({
  images,
  onRemove,
}: {
  images: string[]
  onRemove?: (src: string) => void
}) {
  if (images.length === 0) return null
  return (
    <div
      className={cn(
        "grid gap-2",
        images.length === 1 ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-3"
      )}
    >
      {images.map((src, i) => (
        <div
          key={src}
          className="group relative overflow-hidden rounded-xl border bg-muted"
        >
          <a
            href={src}
            target="_blank"
            rel="noopener"
            aria-label={`Open picture ${i + 1} full size`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a private /files picture, served with the login cookie */}
            <img
              src={src}
              alt=""
              className={cn(
                "w-full object-cover",
                images.length === 1 ? "max-h-[28rem]" : "aspect-square"
              )}
            />
          </a>
          {onRemove && (
            <Button
              variant="secondary"
              size="icon-sm"
              className="absolute top-2 right-2 opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
              aria-label={`Remove picture ${i + 1}`}
              onClick={() => onRemove(src)}
            >
              <IconX />
            </Button>
          )}
        </div>
      ))}
    </div>
  )
}
