"use client"

import { IconBrandGithub, IconBrandGoogleFilled, IconMail } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { linkAccount, useAccounts, useUnlinkAccount } from "@/features/account"

const PROVIDERS = [
  { id: "google", name: "Google", icon: IconBrandGoogleFilled },
  { id: "github", name: "GitHub", icon: IconBrandGithub },
] as const

export function LinkedAccounts() {
  const { data: accounts, isPending, error, refetch } = useAccounts()
  const unlink = useUnlinkAccount()
  // provider name -> that account's id (needed to unlink it)
  const linked = new Map(accounts?.map((a) => [a.providerId, a.id]))

  return (
    <Card>
      <CardHeader>
        <CardTitle>Login methods</CardTitle>
        <CardDescription>
          Link Google or GitHub to log in with one click. You can&apos;t remove
          your last login method.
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
            {linked.has("credential") && (
              <Row icon={<IconMail />} name="Email & password" status="Linked" />
            )}
            {PROVIDERS.map((p) => (
              <Row
                key={p.id}
                icon={<p.icon />}
                name={p.name}
                status={linked.has(p.id) ? "Linked" : "Not linked"}
                action={
                  linked.has(p.id) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={unlink.isPending}
                      onClick={() => unlink.mutate(linked.get(p.id)!)}
                    >
                      Unlink
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => linkAccount(p.id)}>
                      Link
                    </Button>
                  )
                }
              />
            ))}
          </>
        )}
      </CardContent>
    </Card>
  )
}

function Row({
  icon,
  name,
  status,
  action,
}: {
  icon: React.ReactNode
  name: string
  status: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border p-3 [&_svg]:size-5">
      {icon}
      <div className="flex-1">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-muted-foreground">{status}</p>
      </div>
      {action}
    </div>
  )
}
