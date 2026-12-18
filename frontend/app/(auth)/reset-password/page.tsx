import type { Metadata } from "next"
import { Suspense } from "react"
import { AuthShell } from "@/components/AuthForms/auth-shell"
import { ResetPasswordForm } from "@/components/AuthForms/reset-password-form"

export const metadata: Metadata = {
  title: "Reset password",
  robots: { index: false },
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      {/* The form reads ?token= with useSearchParams, which needs a Suspense boundary. */}
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  )
}
