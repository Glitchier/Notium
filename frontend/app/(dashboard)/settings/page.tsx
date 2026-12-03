import { ActiveSessions } from "@/components/settings/active-sessions"
import { LinkedAccounts } from "@/components/settings/linked-accounts"

export default function SettingsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage how you log in and where you&apos;re logged in.
        </p>
      </div>
      <LinkedAccounts />
      <ActiveSessions />
    </div>
  )
}
