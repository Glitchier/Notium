import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { boardQueryKeys } from "@/lib/query-keys"

export type BoardSummary = {
  id: string
  title: string
  preview_svg: string
  element_count: number
  created_at: string
  updated_at: string
}

// Elements are Excalidraw's own JSON: the backend stores them without needing to understand them.
export type Board = BoardSummary & {
  elements: Record<string, unknown>[]
  background: string
}

export type BoardPatch = Partial<
  Pick<Board, "title" | "elements" | "background" | "preview_svg">
>

export type BoardPage = { items: BoardSummary[]; total: number }
export const BOARD_PAGE_SIZE = 16

export const useBoards = (page = 1) =>
  useQuery({
    queryKey: [...boardQueryKeys.list, page], // invalidating `list` refreshes every page
    queryFn: () =>
      api<BoardPage>(`/boards?page=${page}&page_size=${BOARD_PAGE_SIZE}`),
    placeholderData: keepPreviousData, // keep showing this page while the next one loads
  })

export const useBoard = (id: string) =>
  useQuery({
    queryKey: boardQueryKeys.detail(id),
    queryFn: () => api<Board>(`/boards/${id}`),
  })

// Hover/tap on a board card: start loading the board and the (large) Excalidraw code before the click.
export const usePrefetchBoard = () => {
  const queryClient = useQueryClient()
  return (id: string) => {
    void import("@excalidraw/excalidraw")
    void queryClient.prefetchQuery({
      queryKey: boardQueryKeys.detail(id),
      queryFn: () => api<Board>(`/boards/${id}`),
      staleTime: 30_000, // don't refetch on every hover
    })
  }
}

export const useCreateBoard = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) =>
      api<Board>("/boards", {
        method: "POST",
        body: JSON.stringify({ title }),
      }),
    onSuccess: (board) => {
      queryClient.setQueryData(boardQueryKeys.detail(board.id), board)
      queryClient.invalidateQueries({ queryKey: boardQueryKeys.list })
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useUpdateBoard = (id: string, { quiet = false } = {}) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: BoardPatch) =>
      api<Board>(`/boards/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    scope: { id: `board-${id}` }, // saves run one after another, never out of order
    onSuccess: (board) => {
      // Safe to write back: the editor only reads its data once, when it opens.
      queryClient.setQueryData(boardQueryKeys.detail(id), board)
      queryClient.invalidateQueries({ queryKey: boardQueryKeys.list })
      if (!quiet) toast.success("Board renamed.")
    },
    onError: (error) => toast.error(`Not saved: ${error.message}`),
  })
}

export const useDeleteBoard = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api(`/boards/${id}`, { method: "DELETE" }),
    onSuccess: (_r, id) => {
      toast.success("Board deleted.")
      queryClient.removeQueries({ queryKey: boardQueryKeys.detail(id) })
      queryClient.invalidateQueries({ queryKey: boardQueryKeys.list })
    },
    onError: (error) => toast.error(error.message),
  })
}
