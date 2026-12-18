import type { Metadata } from "next"
import { AuthShell } from "@/components/AuthForms/auth-shell"
import { LoginForm } from "@/components/AuthForms/login-form"

export const metadata: Metadata = {
  title: "Log in",
  description: "Log in to Notium to open your notes, checklists and whiteboards.",
  alternates: { canonical: "/login" },
}

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  )
}
