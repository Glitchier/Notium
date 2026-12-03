"use client"

import { useRef, useState } from "react"
import type { Editor } from "@tiptap/react"
import { toast } from "sonner"
import {
  IconBulb,
  IconLanguage,
  IconListDetails,
  IconLoader2,
  IconSparkles,
  IconTags,
  IconWand,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import {
  AI_MAX_CHARS,
  type AIOperation,
  completeAI,
  streamAI,
  useAIBlocked,
  useRefreshAIUsage,
} from "@/features/ai"
import { AIMarkdown } from "./ai-markdown"
import { AICaret, AIThinking } from "./thinking"

const LANGUAGES = [
  "English",
  "Hindi",
  "Bengali",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Japanese",
  "Chinese",
  "Arabic",
]

type Job = {
  operation: Extract<
    AIOperation,
    "improve" | "explain" | "summarize" | "translate"
  >
  text: string
  range?: { from: number; to: number } // improve: where the accepted text goes
}

const TITLES: Record<Job["operation"], string> = {
  improve: "Improve writing",
  explain: "Explain",
  summarize: "Summary",
  translate: "Translate",
}

type Props = {
  editor: Editor | null
  title: string
  onTitle: (title: string) => void
  onTags: (tags: string[]) => void
}

export function NoteAIMenu({ editor, title, onTitle, onTags }: Props) {
  const blocked = useAIBlocked()
  const refreshUsage = useRefreshAIUsage()
  const [job, setJob] = useState<Job | null>(null)
  const [language, setLanguage] = useState("English")
  const [output, setOutput] = useState("")
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">(
    "idle"
  )
  const [error, setError] = useState("")
  const [naming, setNaming] = useState(false)
  const abort = useRef<AbortController | null>(null)

  const selection = () => {
    if (!editor) return null
    const { from, to } = editor.state.selection
    const text = editor.state.doc.textBetween(from, to, "\n").trim()
    return text ? { text, range: { from, to } } : null
  }

  const noteText = () =>
    editor?.getText({ blockSeparator: "\n\n" }).trim() ?? ""

  const run = async (next: Job, lang?: string) => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setJob(next)
    setOutput("")
    setError("")
    setStatus("running")
    try {
      await streamAI(
        {
          operation: next.operation,
          text: next.text.slice(0, AI_MAX_CHARS),
          language: lang,
        },
        (piece) => setOutput((o) => o + piece),
        controller.signal
      )
      setStatus("done")
    } catch (e) {
      if (controller.signal.aborted) return
      setStatus("error")
      setError((e as Error).message) // FastAPI's friendly 429/503 text arrives here
    } finally {
      refreshUsage()
    }
  }

  const start = (operation: Job["operation"]) => {
    if (operation === "improve" || operation === "explain") {
      const sel = selection()
      if (!sel) return toast.info("Select some text in the note first.")
      return run({ operation, ...sel })
    }
    const text = noteText()
    if (!text) return toast.info("Write something first.")
    if (operation === "translate") {
      setJob({ operation, text }) // wait for a language choice
      setOutput("")
      setStatus("idle")
      return
    }
    run({ operation, text })
  }

  const titleAndTags = async () => {
    const text = noteText()
    if (!text) return toast.info("Write something first.")
    setNaming(true)
    try {
      const body = `${title}\n\n${text}`.slice(0, AI_MAX_CHARS)
      // Two requests, one after the other: each is checked against your quota.
      const t = await completeAI({ operation: "title", text: body })
      if (t.text) onTitle(t.text.replace(/^["']|["']$/g, "").slice(0, 200))
      const g = await completeAI({ operation: "tags", text: body })
      if (g.tags?.length) onTags(g.tags)
      toast.success("Title and tags suggested.")
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setNaming(false)
      refreshUsage()
    }
  }

  const accept = () => {
    if (!editor || !job?.range) return
    const parts = output.trim().split(/\n{2,}/)
    const content =
      parts.length === 1
        ? { type: "text", text: parts[0] }
        : parts.map((p) => ({
            type: "paragraph",
            content: p ? [{ type: "text", text: p }] : [],
          }))
    // Inserted as plain text nodes: model output is untrusted, never parsed as HTML.
    editor.chain().focus().insertContentAt(job.range, content).run()
    close()
  }

  const close = () => {
    abort.current?.abort()
    setJob(null)
  }

  return (
    <>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                disabled={!editor || naming}
                aria-label="AI tools"
              >
                {naming ? (
                  <IconLoader2 className="animate-spin" />
                ) : (
                  <IconSparkles />
                )}
                AI
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent>
            AI tools: improve, summarize, translate…
          </TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-56">
          {blocked && (
            <>
              <DropdownMenuLabel className="text-xs font-normal text-destructive">
                You&apos;ve used today&apos;s AI quota.
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Selected text
          </DropdownMenuLabel>
          <DropdownMenuItem
            disabled={blocked}
            onSelect={() => start("improve")}
          >
            <IconWand /> Improve writing
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={blocked}
            onSelect={() => start("explain")}
          >
            <IconBulb /> Explain
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="text-xs text-muted-foreground">
            Whole note
          </DropdownMenuLabel>
          <DropdownMenuItem
            disabled={blocked}
            onSelect={() => start("summarize")}
          >
            <IconListDetails /> Summarize
          </DropdownMenuItem>
          <DropdownMenuItem
            disabled={blocked}
            onSelect={() => start("translate")}
          >
            <IconLanguage /> Translate…
          </DropdownMenuItem>
          <DropdownMenuItem disabled={blocked} onSelect={titleAndTags}>
            <IconTags /> Suggest title &amp; tags
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Sheet open={job !== null} onOpenChange={(open) => !open && close()}>
        <SheetContent className="sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>{job ? TITLES[job.operation] : ""}</SheetTitle>
            <SheetDescription>
              {job?.operation === "improve"
                ? "Nothing changes in your note unless you accept."
                : "Generated by AI from your note. Check it before relying on it."}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4">
            {job?.operation === "translate" && (
              <div className="flex gap-2">
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="flex-1" aria-label="Language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  disabled={status === "running" || blocked}
                  onClick={() => run(job, language)}
                >
                  Translate
                </Button>
              </div>
            )}

            {status === "error" ? (
              <p className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
                {error}
              </p>
            ) : (
              (output || status === "running") && (
                <div
                  className="animate-in rounded-md border bg-muted/30 p-3 text-sm duration-300 fade-in motion-reduce:animate-none"
                  aria-live="polite"
                >
                  {!output ? (
                    <AIThinking label="Thinking…" />
                  ) : (
                    <div
                      className={
                        status === "running" ? "[&>div]:inline" : undefined
                      }
                    >
                      <AIMarkdown
                        text={output}
                        streaming={status === "running"}
                      />
                      {status === "running" && <AICaret />}
                    </div>
                  )}
                </div>
              )
            )}
          </div>

          <SheetFooter className="flex-row justify-end">
            {job?.operation === "improve" && status === "done" ? (
              <>
                <Button variant="outline" onClick={close}>
                  Discard
                </Button>
                <Button onClick={accept}>Accept</Button>
              </>
            ) : (
              <>
                {status === "done" && (
                  <Button
                    variant="outline"
                    onClick={() =>
                      navigator.clipboard
                        .writeText(output)
                        .then(() => toast.success("Copied."))
                    }
                  >
                    Copy
                  </Button>
                )}
                <Button variant="outline" onClick={close}>
                  Close
                </Button>
              </>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
