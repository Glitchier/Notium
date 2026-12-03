"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { IconEye, IconEyeOff, IconLoader2 } from "@tabler/icons-react"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { useResetPassword } from "@/features/apiStore"
import {
  type ResetPasswordInput,
  resetPasswordSchema,
} from "@/features/auth/schemas"

export function ResetPasswordForm() {
  const params = useSearchParams()
  const token = params.get("token")

  if (!token || params.get("error")) {
    return (
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Link invalid or expired</CardTitle>
          <CardDescription>
            Reset links work once and expire after an hour.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Field>
            <Button asChild>
              <Link href="/forgot-password">Send a new link</Link>
            </Button>
            <FieldDescription className="text-center">
              <Link href="/login">Back to login</Link>
            </FieldDescription>
          </Field>
        </CardContent>
      </Card>
    )
  }

  return <NewPasswordForm token={token} />
}

function NewPasswordForm({ token }: { token: string }) {
  const reset = useResetPassword(token)
  const [show, setShow] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema) })

  // One switch for both boxes, so you can compare what you typed.
  const eye = (
    <InputGroupAddon align="inline-end">
      <InputGroupButton
        type="button"
        size="icon-xs"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Hide passwords" : "Show passwords"}
      >
        {show ? <IconEye /> : <IconEyeOff />}
      </InputGroupButton>
    </InputGroupAddon>
  )

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">Choose a new password</CardTitle>
        <CardDescription>
          You&apos;ll be logged out on every other device.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((v) => reset.mutate(v))}>
          <FieldGroup className="gap-3">
            <Field className="gap-1">
              <FieldLabel htmlFor="password">New password</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="password"
                  type={show ? "text" : "password"}
                  placeholder="Enter new password"
                  autoComplete="new-password"
                  autoFocus
                  {...register("password")}
                />
                {eye}
              </InputGroup>
              <FieldDescription
                className={errors.password ? "text-destructive" : undefined}
              >
                {errors.password?.message ?? "Must be at least 8 characters long."}
              </FieldDescription>
            </Field>
            <Field className="gap-1">
              <FieldLabel htmlFor="confirm-password">Confirm password</FieldLabel>
              <InputGroup>
                <InputGroupInput
                  id="confirm-password"
                  type={show ? "text" : "password"}
                  placeholder="Re-enter new password"
                  autoComplete="new-password"
                  {...register("confirmPassword")}
                />
                {eye}
              </InputGroup>
              {errors.confirmPassword && (
                <FieldDescription className="text-destructive">
                  {errors.confirmPassword.message}
                </FieldDescription>
              )}
            </Field>
            <Field>
              <Button type="submit" disabled={reset.isPending}>
                {reset.isPending ? (
                  <>
                    <IconLoader2 className="animate-spin" />
                    Changing password...
                  </>
                ) : (
                  "Change password"
                )}
              </Button>
              <FieldDescription className="text-center">
                Remembered it? <Link href="/login">Back to login</Link>
              </FieldDescription>
            </Field>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
