import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { api, toQuery } from "@/lib/api"
import { noteQueryKeys } from "@/lib/query-keys"

// Like Google Keep, a note's body is EITHER rich text OR a checklist. Pictures sit beside it.
export type NoteKind = "text" | "checklist"
export type ListItem = {
  id: string
  text: string
  checked: boolean
  indent: boolean
}

// Mirrors NoteOut in backend/app/notes.py (guide 04, step 3a).
export type Note = {
  id: string
  title: string
  kind: NoteKind
  content_html: string // text notes only ("" in list responses)
  items: ListItem[] // checklists only
  images: string[] // /files/<id> pictures, shown above the body
  snippet: string // plain text: safe to render anywhere
  cover: string | null // first picture in the note (/files/<id>), shown on its card
  folder_id: string | null
  is_favorite: boolean
  is_archived: boolean
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export type NotePage = { items: Note[]; total: number }
export type View = "all" | "favorites" | "archived" | "trash"
export type Sort = "updated" | "created" | "title"

export type NoteListParams = {
  view: View
  folder_id?: string
  q?: string
  sort?: Sort
  page?: number
  page_size?: number
  semantic?: boolean // guide 06: hybrid keyword + meaning search
}

export type NotePatch = Partial<
  Pick<
    Note,
    | "title"
    | "kind"
    | "content_html"
    | "items"
    | "images"
    | "is_favorite"
    | "is_archived"
  >
> & { folder_id?: string | null }

export type NoteVersion = {
  id: string
  title: string
  created_at: string
  snippet: string
}

export const PAGE_SIZE = 16

export const useNotes = (params: NoteListParams) =>
  useQuery({
    queryKey: noteQueryKeys.list(params),
    queryFn: () =>
      api<NotePage>(`/notes${toQuery({ page_size: PAGE_SIZE, ...params })}`),
    placeholderData: keepPreviousData, // keep the old page visible while the next loads
  })

export const useNote = (id: string) =>
  useQuery({
    queryKey: noteQueryKeys.detail(id),
    queryFn: () => api<Note>(`/notes/${id}`),
    staleTime: Infinity, // while a note is open, the editor is the source of truth
  })

export const useCreateNote = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      body: Partial<
        Pick<Note, "title" | "kind" | "content_html" | "items" | "images">
      > & { folder_id?: string | null }
    ) => api<Note>("/notes", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (note) => {
      // The note page can open instantly from this, without asking the server again.
      queryClient.setQueryData(noteQueryKeys.detail(note.id), note)
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.lists })
    },
    onError: (error) => toast.error(error.message),
  })
}

// Saves for one note run one at a time, in order (`scope`), so an old save can't land last.
export const useUpdateNote = (id: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (patch: NotePatch) =>
      api<Note>(`/notes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    scope: { id: `note-${id}` },
    onSuccess: () => {
      // Lists change; the open note's cache does NOT get the response written back
      // (that would reset the editor and eat what you typed since).
      queryClient.invalidateQueries({
        queryKey: [...noteQueryKeys.all, "list"],
      })
    },
    onError: (error) => toast.error(`Not saved: ${error.message}`),
  })
}

// Favorite / archive from a list: an optimistic update, so the UI reacts instantly.
export const useToggleNote = () => {
  const queryClient = useQueryClient()
  type Vars = {
    id: string
    patch: Pick<NotePatch, "is_favorite" | "is_archived">
  }
  return useMutation({
    mutationFn: ({ id, patch }: Vars) =>
      api<Note>(`/notes/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onMutate: async ({ id, patch }: Vars) => {
      await queryClient.cancelQueries({ queryKey: noteQueryKeys.all })
      const previous = queryClient.getQueriesData({
        queryKey: noteQueryKeys.all,
      })
      queryClient.setQueriesData<NotePage | Note>(
        { queryKey: noteQueryKeys.all },
        (old) => {
          if (!old) return old
          if ("total" in old)
            // a list page (a note has `items` too: its checklist)
            return {
              ...old,
              items: old.items.map((n) =>
                n.id === id ? { ...n, ...patch } : n
              ),
            }
          return old.id === id ? { ...old, ...patch } : old
        }
      )
      return { previous }
    },
    onError: (error, _vars, context) => {
      context?.previous.forEach(([key, data]) =>
        queryClient.setQueryData(key, data)
      ) // roll back
      toast.error(error.message)
    },
    // Lists only: refetching an open note would reset its editor.
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: [...noteQueryKeys.all, "list"],
      }),
  })
}

function useNoteAction(
  request: (id: string) => Promise<unknown>,
  success: string
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: request,
    onSuccess: () => {
      toast.success(success)
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all })
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useTrashNote = () =>
  useNoteAction(
    (id) => api(`/notes/${id}`, { method: "DELETE" }),
    "Moved to the bin."
  )

export const useRestoreNote = () =>
  useNoteAction(
    (id) => api(`/notes/${id}/restore`, { method: "POST" }),
    "Note restored."
  )

export const useDeleteForever = () =>
  useNoteAction(
    (id) => api(`/notes/${id}/permanent`, { method: "DELETE" }),
    "Note deleted forever."
  )

export const useVersions = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: noteQueryKeys.versions(id),
    queryFn: () => api<NoteVersion[]>(`/notes/${id}/versions`),
    enabled,
  })

export const useRestoreVersion = (id: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (versionId: string) =>
      api<Note>(`/notes/${id}/versions/${versionId}/restore`, {
        method: "POST",
      }),
    onSuccess: (note) => {
      // Here we DO want the editor reset: the user asked for the old content.
      queryClient.setQueryData(noteQueryKeys.detail(id), note)
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all })
      toast.success("Version restored.")
    },
    onError: (error) => toast.error(error.message),
  })
}
