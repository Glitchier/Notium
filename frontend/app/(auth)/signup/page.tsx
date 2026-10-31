import { SignupForm } from "@/components/AuthForms/signup-form"
import { ThemeToggle } from "@/components/ThemeToggle"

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
