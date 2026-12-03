import { z } from "zod"

// Signup Schema
export const signupSchema = z
  .object({
    name: z.string().min(1, "Name is required.").max(100),
    email: z.email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Must be at least 8 characters long.")
      .max(128, "Must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export type SignupInput = z.infer<typeof signupSchema>

// Login Schema
export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Must be at least 8 characters long.")
    .max(128, "Must be 128 characters or fewer."),
})

export type LoginInput = z.infer<typeof loginSchema>

// Forgot password
export const forgotPasswordSchema = z.object({
  email: z.email("Enter a valid email address."),
})

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>

// Reset password
export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Must be at least 8 characters long.")
      .max(128, "Must be 128 characters or fewer."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
