import type { Metadata } from "next"
import { AuthShell } from "@/components/AuthForms/auth-shell"
import { ForgotPasswordForm } from "@/components/AuthForms/forgot-password-form"

export const metadata: Metadata = {
  title: "Forgot password",
  robots: { index: false },
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  )
}
