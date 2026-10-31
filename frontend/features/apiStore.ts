// Sign Up query

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { LoginInput, SignupInput } from "./auth/schemas"
import { authClient } from "@/lib/auth-client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { authQueryKeys } from "@/lib/query-keys"

export const useSignUp = () => {
  const router = useRouter()
  return useMutation({
    mutationFn: async (values: SignupInput) => {
      const { data, error } = await authClient.signUp.email({
        name: values.name,
        email: values.email,
        password: values.password,
      })
      if (error) {
        throw new Error(error.message || "Failed to create account.")
      }
      return data
    },
    onSuccess: () => {
      toast.success("Account created! Check your email to verify it before logging in.")
      router.replace("/login")
    },

    onError: (error) => {
      toast.error(error.message || "Failed to create account.")
    },
  })
}

export const useLogin = () => {
  const router = useRouter()
  return useMutation({
    mutationFn: async (values: LoginInput) => {
      const { data, error } = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      })
      if (error) {
        throw new Error(error.message || "Failed to login.")
      }
      return data
    },
    onSuccess: () => {
      toast.success("Logged In successfully.")
      router.replace("/")
    },

    onError: (error) => {
      toast.error(error.message || "Failed to login. Try Again.")
    },
  })
}

export const useLogout = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  return useMutation({
    mutationFn: async () => {
      const { data, error } = await authClient.signOut()

      if (error) {
        throw new Error(error.message || "Failed to logout.")
      }

      return data
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: authQueryKeys.currentUser,
      })
      toast.success("Logged out successfully.")
      router.replace("/login")
    },

    onError: (error) => {
      toast.error(error.message || "Failed to logout.")
    },
  })
}
