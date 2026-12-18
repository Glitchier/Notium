import type { Metadata } from "next"
import { headers } from "next/headers"
import { ActiveSessions } from "@/components/settings/active-sessions"
import { LinkedAccounts } from "@/components/settings/linked-accounts"
import { auth } from "@/lib/auth"
import { DEMO } from "@/lib/demo"

export const metadata: Metadata = { title: "Settings" }

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  const isDemo = session?.user.email === DEMO.email
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage how you log in and where you&apos;re logged in.
        </p>
      </div>
      {isDemo ? (
        <p className="rounded-lg border p-4 text-sm">
          You&apos;re using the shared demo account, so these settings are
          turned off. Other visitors can see what you write here. Sign up free
          to get your own private notes.
        </p>
      ) : (
        <>
          <LinkedAccounts />
          <ActiveSessions />
        </>
      )}
    </div>
  )
}
