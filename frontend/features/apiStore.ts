import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { authClient } from "@/lib/auth-client"
import { clearApiToken } from "@/lib/api"
import type {
  ForgotPasswordInput,
  LoginInput,
  ResetPasswordInput,
  SignupInput,
} from "./auth/schemas"

type AuthError = { message?: string; status?: number } | null

// Better Auth returns { data, error } instead of throwing. Turn the error into a thrown one
// so TanStack Query's onError runs, with a friendly message for rate limits.
function unwrap<T>({ data, error }: { data: T; error: AuthError }, fallback: string) {
  if (error) {
    throw new Error(
      error.status === 429
        ? "Too many attempts. Try again in a minute."
        : error.message || fallback
    )
  }
  return data
}

export const useSignUp = () => {
  const router = useRouter()
  return useMutation({
    mutationFn: async (values: SignupInput) =>
      unwrap(
        await authClient.signUp.email({
          name: values.name,
          email: values.email,
          password: values.password,
        }),
        "Failed to create account."
      ),
    onSuccess: () => {
      toast.success(
        "Account created! Check your email to verify it before logging in."
      )
      router.replace("/login")
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useLogin = () => {
  const router = useRouter()
  return useMutation({
    mutationFn: async (values: LoginInput) =>
      unwrap(
        await authClient.signIn.email({
          email: values.email,
          password: values.password,
        }),
        "Failed to login."
      ),
    onSuccess: () => {
      toast.success("Logged in successfully.")
      router.replace("/notes")
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useLogout = () => {
  const queryClient = useQueryClient()
  const router = useRouter()
  return useMutation({
    mutationFn: async () =>
      unwrap(await authClient.signOut(), "Failed to logout."),
    onSuccess: () => {
      // clear(), not invalidate: the next person on this browser must not see cached notes.
      clearApiToken()
      queryClient.clear()
      toast.success("Logged out successfully.")
      router.replace("/login")
    },
    onError: (error) => toast.error(error.message),
  })
}

export const useForgotPassword = () =>
  useMutation({
    mutationFn: async (values: ForgotPasswordInput) =>
      unwrap(
        await authClient.requestPasswordReset({
          email: values.email,
          redirectTo: "/reset-password",
        }),
        "Something went wrong. Try again."
      ),
    // Same message whether or not the account exists: never reveal who has an account.
    onSuccess: () =>
      toast.success(
        "If an account exists for that email, we've sent a reset link."
      ),
    onError: (error) => toast.error(error.message),
  })

export const useResetPassword = (token: string) => {
  const router = useRouter()
  return useMutation({
    mutationFn: async (values: ResetPasswordInput) =>
      unwrap(
        await authClient.resetPassword({ newPassword: values.password, token }),
        "This link is invalid or expired."
      ),
    onSuccess: () => {
      toast.success("Password changed. Log in with your new password.")
      router.replace("/login")
    },
    onError: (error) => toast.error(error.message),
  })
}

export const signInWith = (provider: "google" | "github") =>
  // On failure Better Auth sends you to /login?error=<code>, which the login form shows.
  authClient.signIn.social({ provider, callbackURL: "/notes", errorCallbackURL: "/login" })
