import Link from "next/link"
import { IconBackground } from "@tabler/icons-react"
import { ThemeToggle } from "@/components/ThemeToggle"

// The centred logo + card layout shared by login, forgot-password and reset-password.
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-background p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="flex w-full max-w-sm flex-col gap-6">
        <Link href="/" className="flex items-center gap-2 self-center font-medium">
          <div className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <IconBackground className="size-4" />
          </div>
          Notium
        </Link>
        {children}
      </div>
    </div>
  )
}
