import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { authClient } from "@/lib/auth-client"
import { accountQueryKeys } from "@/lib/query-keys"

type Result<T> = { data: T | null; error: { message?: string } | null }

async function unwrap<T>(call: Promise<Result<T>>): Promise<T> {
  const { data, error } = await call
  if (error || data === null) throw new Error(error?.message || "Request failed")
  return data
}

export const useAccounts = () =>
  useQuery({
    queryKey: accountQueryKeys.accounts,
    queryFn: () => unwrap(authClient.listAccounts()),
  })

export const useUnlinkAccount = () => {
  const queryClient = useQueryClient()
  return useMutation({
    // Better Auth 1.7+: unlink by the account's own id (from listAccounts), not the provider name.
    mutationFn: (accountId: string) =>
      unwrap(authClient.unlinkAccount({ accountId })),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.accounts }),
    // Better Auth refuses to unlink your last login method; its message says so.
    onError: (error) => toast.error(error.message),
  })
}

export const linkAccount = (provider: "google" | "github") =>
  authClient.linkSocial({ provider, callbackURL: "/settings" })

export const useSessions = () =>
  useQuery({
    queryKey: accountQueryKeys.sessions,
    queryFn: () => unwrap(authClient.listSessions()),
  })

export const useRevokeSession = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) => unwrap(authClient.revokeSession({ token })),
    onSuccess: () => {
      toast.success("Session revoked.")
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.sessions })
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useRevokeOtherSessions = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => unwrap(authClient.revokeOtherSessions()),
    onSuccess: () => {
      toast.success("Logged out everywhere else.")
      queryClient.invalidateQueries({ queryKey: accountQueryKeys.sessions })
    },
    onError: (error) => toast.error(error.message),
  })
}

// "Chrome on Windows" from a user-agent string. A few includes() are enough; no library.
export function describeUserAgent(ua?: string | null) {
  if (!ua) return "Unknown device"
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("OPR/")
      ? "Opera"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Chrome/")
          ? "Chrome"
          : ua.includes("Safari/")
            ? "Safari"
            : "Browser"
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Android")
      ? "Android"
      : ua.includes("iPhone") || ua.includes("iPad")
        ? "iOS"
        : ua.includes("Mac OS")
          ? "macOS"
          : ua.includes("Linux")
            ? "Linux"
            : "unknown OS"
  return `${browser} on ${os}`
}
