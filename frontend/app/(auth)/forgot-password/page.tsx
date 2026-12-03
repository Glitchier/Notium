import { AuthShell } from "@/components/AuthForms/auth-shell"
import { ForgotPasswordForm } from "@/components/AuthForms/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotPasswordForm />
    </AuthShell>
  )
}
