import type { Metadata } from "next"
import { SignupForm } from "@/components/AuthForms/signup-form"
import { ThemeToggle } from "@/components/ThemeToggle"

export const metadata: Metadata = {
  title: "Create a free account",
  description:
    "Sign up for Notium with email, Google or GitHub. Free, with no card needed.",
  alternates: { canonical: "/signup" },
}

export default function SignupPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-lg">
        <SignupForm />
      </div>
    </div>
  )
}
