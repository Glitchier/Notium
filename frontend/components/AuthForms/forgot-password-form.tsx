"use client"

import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { IconLoader2 } from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { useForgotPassword } from "@/features/apiStore"
import {
  type ForgotPasswordInput,
  forgotPasswordSchema,
} from "@/features/auth/schemas"

export function ForgotPasswordForm() {
  const forgot = useForgotPassword()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) })

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Forgot your password?</CardTitle>
        <CardDescription>
          Enter your email and we&apos;ll send you a reset link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {forgot.isSuccess ? (
          <Field>
            <FieldDescription className="text-center">
              If an account exists for that email, we&apos;ve sent a reset
              link. Check your inbox (and spam). It expires in an hour.
            </FieldDescription>
            <Button asChild>
              <Link href="/login">Back to login</Link>
            </Button>
            <FieldDescription className="text-center">
              Didn&apos;t get it?{" "}
              <button
                type="button"
                onClick={() => forgot.reset()}
                className="underline underline-offset-4 hover:text-primary"
              >
                Try again
              </button>
            </FieldDescription>
          </Field>
        ) : (
          <form onSubmit={handleSubmit((v) => forgot.mutate(v))}>
            <FieldGroup className="gap-3">
              <Field className="gap-1">
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  autoComplete="email"
                  autoFocus
                  {...register("email")}
                />
                {errors.email && (
                  <FieldDescription className="text-destructive">
                    {errors.email.message}
                  </FieldDescription>
                )}
              </Field>
              <Field>
                <Button type="submit" disabled={forgot.isPending}>
                  {forgot.isPending ? (
                    <>
                      <IconLoader2 className="animate-spin" />
                      Sending link...
                    </>
                  ) : (
                    "Send reset link"
                  )}
                </Button>
                <FieldDescription className="text-center">
                  Remembered it? <Link href="/login">Back to login</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
