"use client"

import Link from "next/link"
import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  IconBrandGithub,
  IconBrandGoogleFilled,
  IconEye,
  IconEyeOff,
  IconLoader2,
} from "@tabler/icons-react"
import { useForm } from "react-hook-form"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group"
import { SignupInput, signupSchema } from "@/features/auth/schemas"
import { signInWith, useSignUp } from "@/features/apiStore"

export function SignupForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupInput>({
    resolver: zodResolver(signupSchema),
  })

  const signUpMutation = useSignUp()
  const isLoading = signUpMutation.isPending

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const onSubmit = (values: SignupInput) => signUpMutation.mutate(values)

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="overflow-hidden p-0">
        <CardContent className="p-0">
          <form className="p-6 md:p-8" onSubmit={handleSubmit(onSubmit)}>
            <FieldGroup className="gap-2">
              {/* Header */}
              <div className="flex flex-col items-center gap-2 text-center">
                <h1 className="text-2xl font-bold">Create your account</h1>

                <p className="text-sm text-balance text-muted-foreground">
                  Enter your email below to create your account
                </p>
              </div>

              {/* Name */}
              <Field className="mt-4 gap-1.5">
                <FieldLabel htmlFor="name">Name</FieldLabel>

                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  {...register("name")}
                />

                {errors.name && (
                  <FieldDescription className="text-destructive">
                    {errors.name.message}
                  </FieldDescription>
                )}
              </Field>

              {/* Email */}
              <Field className="mt-4 gap-1.5">
                <FieldLabel htmlFor="email">Email</FieldLabel>

                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  {...register("email")}
                />

                {errors.email && (
                  <FieldDescription className="text-destructive">
                    {errors.email.message}
                  </FieldDescription>
                )}
              </Field>

              {/* Passwords */}
              <Field className="mt-3">
                <div className="grid grid-cols-2 gap-4">
                  {/* Password */}
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="password">Password</FieldLabel>

                    <InputGroup>
                      <InputGroupInput
                        id="password"
                        type={showPassword ? "text" : "password"}
                        placeholder="Enter password"
                        {...register("password")}
                      />

                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-xs"
                          onClick={() => setShowPassword((prev) => !prev)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? <IconEye /> : <IconEyeOff />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>

                    {errors.password && (
                      <FieldDescription className="text-destructive">
                        {errors.password.message}
                      </FieldDescription>
                    )}
                  </Field>

                  {/* Confirm Password */}
                  <Field className="gap-1.5">
                    <FieldLabel htmlFor="confirm-password">
                      Confirm Password
                    </FieldLabel>

                    <InputGroup>
                      <InputGroupInput
                        id="confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Re-enter password"
                        {...register("confirmPassword")}
                      />

                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          type="button"
                          size="icon-xs"
                          onClick={() =>
                            setShowConfirmPassword((prev) => !prev)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showConfirmPassword ? <IconEye /> : <IconEyeOff />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>

                    {errors.confirmPassword && (
                      <FieldDescription className="text-destructive">
                        {errors.confirmPassword.message}
                      </FieldDescription>
                    )}
                  </Field>
                </div>

                <FieldDescription>
                  Must be at least 8 characters long.
                </FieldDescription>
              </Field>

              {/* Submit */}
              <Field>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <IconLoader2 className="animate-spin" />
                      Creating Account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </Button>
              </Field>

              {/* OAuth separator */}
              <FieldSeparator className="my-2 *:data-[slot=field-separator-content]:bg-card">
                Or continue with
              </FieldSeparator>

              {/* OAuth buttons */}
              <Field className="grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  type="button"
                  onClick={() => signInWith("google")}
                >
                  <IconBrandGoogleFilled />
                  <span className="text-xs font-medium">Google</span>
                </Button>

                <Button
                  variant="outline"
                  type="button"
                  onClick={() => signInWith("github")}
                >
                  <IconBrandGithub />
                  <span className="text-xs font-medium">Github</span>
                </Button>
              </Field>

              {/* Login */}
              <FieldDescription className="text-center">
                Already have an account?{" "}
                <Link href="/login" className="underline underline-offset-4">
                  Login
                </Link>
              </FieldDescription>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
