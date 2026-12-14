export const noteQueryKeys = {
  all: ["notes"] as const,
  lists: ["notes", "list"] as const, // every list page at once
  list: (params: object) => ["notes", "list", params] as const,
  detail: (id: string) => ["notes", "detail", id] as const,
  versions: (id: string) => ["notes", "versions", id] as const,
}

export const folderQueryKeys = { all: ["folders"] as const }

export const aiQueryKeys = {
  usage: ["ai", "usage"] as const,
  history: ["ai", "history"] as const,
  related: (id: string) => ["ai", "related", id] as const,
}

export const accountQueryKeys = {
  accounts: ["auth", "accounts"] as const,
  sessions: ["auth", "sessions"] as const,
}

export const boardQueryKeys = {
  all: ["boards"] as const,
  list: ["boards", "list"] as const,
  detail: (id: string) => ["boards", "detail", id] as const,
}
