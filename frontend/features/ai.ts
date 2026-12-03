import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { api, apiResponse } from "@/lib/api"
import { aiQueryKeys } from "@/lib/query-keys"

export type AIOperation =
  "summarize" | "improve" | "explain" | "title" | "tags" | "translate"

export const AI_MAX_CHARS = 20_000 // the backend rejects longer text (it caps tokens, and so quota)

type AIBody = { operation: AIOperation; text: string; language?: string }

// Reads a streamed response piece by piece. TextDecoderStream handles a character
// (an emoji, Hindi script…) whose bytes are split across two chunks.
async function readStream(res: Response, onText: (piece: string) => void) {
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    onText(value)
  }
}

export async function streamAI(
  body: AIBody,
  onText: (piece: string) => void,
  signal?: AbortSignal
) {
  const res = await apiResponse("/ai/stream", {
    method: "POST",
    body: JSON.stringify(body),
    signal,
  })
  await readStream(res, onText)
}

const completeAI = (body: AIBody) =>
  api<{ text?: string; tags?: string[] }>("/ai/complete", {
    method: "POST",
    body: JSON.stringify(body),
  })

// Ask your notes (guide 06): the first line is JSON sources, the rest is the streamed answer.
export type AskSource = {
  n: number
  title: string
  href: string
  kind: "note" | "whiteboard"
}

export async function askNotes(
  question: string,
  onSources: (sources: AskSource[]) => void,
  onText: (piece: string) => void,
  signal?: AbortSignal
) {
  const res = await apiResponse("/ai/ask", {
    method: "POST",
    body: JSON.stringify({ question }),
    signal,
  })
  let head: string | null = ""
  await readStream(res, (piece) => {
    if (head === null) return onText(piece)
    head += piece
    const nl = head.indexOf("\n")
    if (nl === -1) return
    onSources(JSON.parse(head.slice(0, nl)) as AskSource[])
    const rest = head.slice(nl + 1)
    head = null
    if (rest) onText(rest)
  })
}

export type AIUsage = { used: number; limit: number }

export const useAIUsage = () =>
  useQuery({
    queryKey: aiQueryKeys.usage,
    queryFn: () => api<AIUsage>("/ai/usage"),
    staleTime: 60_000,
  })

// After any AI call: the meter and the history page are out of date.
export const useRefreshAIUsage = () => {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: aiQueryKeys.usage })
    queryClient.invalidateQueries({ queryKey: aiQueryKeys.history })
  }
}

// ✨ Title & tags: two requests, one after the other (each is checked against your quota).
// The title is applied as soon as it arrives, so it's kept even if the tags request then fails.
export const useSuggestTitleAndTags = ({
  onTitle,
  onTags,
}: {
  onTitle: (title: string) => void
  onTags: (tags: string[]) => void
}) => {
  const refreshUsage = useRefreshAIUsage()
  return useMutation({
    mutationFn: async (text: string) => {
      const body = text.slice(0, AI_MAX_CHARS)
      const t = await completeAI({ operation: "title", text: body })
      if (t.text) onTitle(t.text.replace(/^["']|["']$/g, "").slice(0, 200))
      const g = await completeAI({ operation: "tags", text: body })
      if (g.tags?.length) onTags(g.tags)
    },
    onSuccess: () => toast.success("Title and tags suggested."),
    onError: (error) => toast.error(error.message),
    onSettled: refreshUsage,
  })
}

export const useAIBlocked = () => {
  const { data } = useAIUsage()
  return data ? data.used >= data.limit : false
}

export type AIHistoryEntry = {
  id: string
  operation: string
  status: "pending" | "ok" | "error"
  created_at: string
}

export const AI_HISTORY_PAGE_SIZE = 16

export const useAIHistory = (page = 1) =>
  useQuery({
    queryKey: [...aiQueryKeys.history, page], // invalidating `history` refreshes every page
    queryFn: () =>
      api<{ items: AIHistoryEntry[]; total: number }>(
        `/ai/history?page=${page}&page_size=${AI_HISTORY_PAGE_SIZE}`
      ),
    placeholderData: keepPreviousData,
  })

export const useRelatedNotes = (noteId: string) =>
  useQuery({
    queryKey: aiQueryKeys.related(noteId),
    queryFn: () =>
      api<{ id: string; title: string }[]>(`/ai/related/${noteId}`),
    staleTime: 5 * 60_000,
    retry: false, // AI unavailable → just hide the section
  })
