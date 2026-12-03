"use client"

import { formatDistanceToNow } from "date-fns"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  describeUserAgent,
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from "@/features/account"
import { authClient } from "@/lib/auth-client"

export function ActiveSessions() {
  const { data: sessions, isPending, error, refetch } = useSessions()
  const current = authClient.useSession().data?.session.token
  const revoke = useRevokeSession()
  const revokeOthers = useRevokeOtherSessions()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active sessions</CardTitle>
        <CardDescription>
          Devices logged in to your account. A revoked device may keep API
          access for up to 15 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isPending ? (
          <Skeleton className="h-28" />
        ) : error ? (
          <div className="flex items-center gap-3 text-sm text-destructive">
            {error.message}
            <Button size="sm" variant="outline" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : (
          <>
            {sessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <div className="flex-1">
                  <p className="flex items-center gap-2 text-sm font-medium">
                    {describeUserAgent(s.userAgent)}
                    {s.token === current && <Badge>This device</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.ipAddress || "Unknown IP"} · signed in{" "}
                    {formatDistanceToNow(new Date(s.createdAt), { addSuffix: true })}
                  </p>
                </div>
                {s.token !== current && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(s.token)}
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
            {sessions.length > 1 && (
              <Button
                variant="destructive"
                className="self-start"
                disabled={revokeOthers.isPending}
                onClick={() => revokeOthers.mutate()}
              >
                Log out all other devices
              </Button>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
