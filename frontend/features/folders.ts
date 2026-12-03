import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { api } from "@/lib/api"
import { folderQueryKeys, noteQueryKeys } from "@/lib/query-keys"

export type Folder = { id: string; name: string }

export const useFolders = () =>
  useQuery({ queryKey: folderQueryKeys.all, queryFn: () => api<Folder[]>("/folders") })

function useFolderMutation<V>(request: (v: V) => Promise<unknown>, success: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: request,
    onSuccess: () => {
      toast.success(success)
      queryClient.invalidateQueries({ queryKey: folderQueryKeys.all })
      queryClient.invalidateQueries({ queryKey: noteQueryKeys.all })
    },
    // 409 "You already have a folder with that name" comes straight from FastAPI.
    onError: (error) => toast.error(error.message),
  })
}

export const useCreateFolder = () =>
  useFolderMutation(
    (name: string) => api<Folder>("/folders", { method: "POST", body: JSON.stringify({ name }) }),
    "Folder created."
  )

export const useRenameFolder = () =>
  useFolderMutation(
    ({ id, name }: Folder) =>
      api<Folder>(`/folders/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
    "Folder renamed."
  )

export const useDeleteFolder = () =>
  useFolderMutation(
    (id: string) => api(`/folders/${id}`, { method: "DELETE" }),
    "Folder deleted. Its notes moved to All Notes."
  )
