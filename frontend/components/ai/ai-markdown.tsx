"use client"

import Link from "next/link"
import Markdown from "react-markdown"
import type { AskSource } from "@/features/ai"
import { cn } from "@/lib/utils"

type Props = {
  text: string
  sources?: AskSource[]
  streaming?: boolean
  className?: string
}

// Renders the model's Markdown. react-markdown never renders raw HTML, so model output can't inject markup.
export function AIMarkdown({
  text,
  sources = [],
  streaming,
  className,
}: Props) {
  const byNumber = new Map(sources.map((s) => [s.n, s]))
  const byHref = new Map(sources.map((s) => [s.href, s]))
  // "[2]" → a link to source 2. Numbers that aren't real sources stay plain text.
  const linked = text.replace(/\[(\d+)\](?!\()/g, (match, n: string) => {
    const source = byNumber.get(Number(n))
    return source ? `[${n}](${source.href})` : match
  })

  return (
    <div
      className={cn(
        "prose prose-sm max-w-none dark:prose-invert prose-p:my-2 prose-p:leading-relaxed prose-strong:font-semibold prose-ol:my-2 prose-ul:my-2 prose-li:my-0.5 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        streaming && "[&>p:last-child]:inline", // keeps the typing caret on the same line
        className
      )}
    >
      <Markdown
        components={{
          a: ({ href = "", children }) => {
            const source = byHref.get(href)
            return source ? (
              <Link
                href={href}
                title={source.title || "Untitled"}
                className="mx-0.5 inline-flex h-4.5 min-w-4.5 -translate-y-px items-center justify-center rounded-full bg-primary/15 px-1 align-middle text-[0.7rem] font-semibold text-primary no-underline transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {children}
              </Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            )
          },
        }}
      >
        {linked}
      </Markdown>
    </div>
  )
}
