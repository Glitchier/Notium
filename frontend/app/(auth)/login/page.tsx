import { AuthShell } from "@/components/AuthForms/auth-shell"
import { LoginForm } from "@/components/AuthForms/login-form"

export default function LoginPage() {
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  )
}
