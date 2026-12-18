"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { authClient } from "@/lib/auth-client"

// The page itself is static (fast, cacheable). Only these buttons know whether you're signed in.
export function StartButton({ className }: { className?: string }) {
  const { data } = authClient.useSession()
  return (
    <Button asChild size="lg" className={className}>
      <Link href={data ? "/notes" : "/signup"}>
        {data ? "Open your notes" : "Start writing"}
      </Link>
    </Button>
  )
}

export function LoginButton(
  props: Pick<
    React.ComponentProps<typeof Button>,
    "size" | "variant" | "className"
  >
) {
  const { data } = authClient.useSession()
  if (data) return null
  return (
    <Button asChild {...props}>
      <Link href="/login">Log in</Link>
    </Button>
  )
}
