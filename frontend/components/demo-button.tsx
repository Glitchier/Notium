"use client"

import { IconLoader2 } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { useLogin } from "@/features/apiStore"
import { DEMO } from "@/lib/demo"

// Signs you in to the shared demo account: no sign-up, one click.
export function DemoButton({ className }: { className?: string }) {
  const login = useLogin()
  return (
    <Button
      type="button"
      variant="outline"
      className={className}
      disabled={login.isPending || login.isSuccess}
      onClick={() => login.mutate(DEMO)}
    >
      {(login.isPending || login.isSuccess) && (
        <IconLoader2 className="animate-spin" />
      )}
      Try the demo
    </Button>
  )
}
