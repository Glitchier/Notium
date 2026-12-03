"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  IconArrowUp,
  IconFileText,
  IconLoader2,
  IconSparkles,
  IconVectorBezier2,
} from "@tabler/icons-react"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Message, MessageAvatar, MessageContent } from "@/components/ui/message"
import { Textarea } from "@/components/ui/textarea"
import {
  type AskSource,
  askNotes,
  useAIBlocked,
  useRefreshAIUsage,
} from "@/features/ai"
import { AIMarkdown } from "./ai-markdown"
import { AICaret, AIThinking } from "./thinking"

type Turn = {
  question: string
  answer: string
  sources: AskSource[]
  status: "running" | "done" | "error"
}

// Only the sources the answer actually cited: the rest were retrieved but not used.
function cited(t: Turn) {
  const used = new Set(
    [...t.answer.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]))
  )
  return t.sources.filter((s) => used.has(s.n))
}

function SourceList({ sources }: { sources: AskSource[] }) {
  if (!sources.length) return null
  return (
    <div className="flex animate-in flex-wrap gap-2 duration-500 fade-in slide-in-from-bottom-1 motion-reduce:animate-none">
      {sources.map((s) => (
        <Link
          key={s.n}
          href={s.href}
          className="group inline-flex max-w-64 items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs transition-colors hover:border-primary/40 hover:bg-primary/5"
        >
          <span className="flex size-4.5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[0.65rem] font-semibold text-primary">
            {s.n}
          </span>
          {s.kind === "whiteboard" ? (
            <IconVectorBezier2 className="size-3.5 shrink-0 text-muted-foreground" />
          ) : (
            <IconFileText className="size-3.5 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate text-muted-foreground group-hover:text-foreground">
            {s.title || "Untitled"}
          </span>
        </Link>
      ))}
    </div>
  )
}

export function AskNotes() {
  const [turns, setTurns] = useState<Turn[]>([])
  const [question, setQuestion] = useState("")
  const blocked = useAIBlocked()
  const refreshUsage = useRefreshAIUsage()
  const bottom = useRef<HTMLDivElement>(null)
  const running = turns.at(-1)?.status === "running"

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" }) // braces: newer browsers return a Promise here
  }, [turns])

  const update = (patch: Partial<Turn> | ((t: Turn) => Partial<Turn>)) =>
    setTurns((all) => {
      const last = all.at(-1)!
      return [
        ...all.slice(0, -1),
        { ...last, ...(typeof patch === "function" ? patch(last) : patch) },
      ]
    })

  const ask = async (e?: React.FormEvent) => {
    e?.preventDefault()
    const q = question.trim().slice(0, 1000)
    if (!q || running) return
    setQuestion("")
    setTurns((all) => [
      ...all,
      { question: q, answer: "", sources: [], status: "running" },
    ])
    try {
      await askNotes(
        q,
        (sources) => update({ sources }),
        (piece) => update((t) => ({ answer: t.answer + piece }))
      )
      update({ status: "done" })
    } catch (err) {
      update({ status: "error", answer: (err as Error).message })
    } finally {
      refreshUsage()
    }
  }

  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Ask your notes</h1>
        <p className="text-sm text-muted-foreground">
          Answers come only from your notes and whiteboards, with numbered links
          to what they used.
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-6" aria-live="polite">
        {turns.length === 0 ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconSparkles />
              </EmptyMedia>
              <EmptyTitle>What did you write about…?</EmptyTitle>
              <EmptyDescription>
                Try “What did I decide about the database?” or “Summarize my
                ideas for the trip.”
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          turns.map((t, i) => (
            <div
              key={i}
              className="flex animate-in flex-col gap-3 duration-300 ease-out fade-in slide-in-from-bottom-2 motion-reduce:animate-none"
            >
              <Message align="end">
                <MessageContent>
                  <Bubble align="end">
                    <BubbleContent>{t.question}</BubbleContent>
                  </Bubble>
                </MessageContent>
              </Message>
              <Message>
                <MessageAvatar className="size-8 self-start bg-primary/10 text-primary">
                  <IconSparkles className="size-4" />
                </MessageAvatar>
                <MessageContent className="pt-1">
                  {t.status === "error" ? (
                    <Bubble variant="destructive">
                      <BubbleContent>{t.answer}</BubbleContent>
                    </Bubble>
                  ) : t.status === "running" && !t.answer ? (
                    <AIThinking
                      label={
                        t.sources.length
                          ? `Reading ${t.sources.length} note${t.sources.length > 1 ? "s" : ""}…`
                          : "Searching your notes…"
                      }
                    />
                  ) : (
                    <div
                      className={
                        t.status === "running" ? "[&>div]:inline" : undefined
                      }
                    >
                      <AIMarkdown
                        text={t.answer}
                        sources={t.sources}
                        streaming={t.status === "running"}
                      />
                      {t.status === "running" && <AICaret />}
                    </div>
                  )}
                  {t.status === "done" && <SourceList sources={cited(t)} />}
                </MessageContent>
              </Message>
            </div>
          ))
        )}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={ask}
        className="sticky bottom-0 flex items-end gap-2 bg-background pt-2 pb-1"
      >
        <Textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) ask(e)
          }}
          maxLength={1000}
          rows={2}
          placeholder={
            blocked
              ? "You've used today's AI quota."
              : "Ask about your notes or whiteboards…"
          }
          disabled={blocked}
          aria-label="Your question"
          className="resize-none"
        />
        <Button
          type="submit"
          size="icon"
          disabled={!question.trim() || running || blocked}
          aria-label="Ask"
        >
          {running ? <IconLoader2 className="animate-spin" /> : <IconArrowUp />}
        </Button>
      </form>
    </div>
  )
}
