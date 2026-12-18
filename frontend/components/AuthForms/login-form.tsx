"use client"

import { cn } from "@/lib/utils"
import { DemoButton } from "@/components/demo-button"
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
  FieldSeparator,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  IconBrandGithub,
  IconBrandGoogleFilled,
  IconEye,
  IconEyeOff,
  IconLoader2,
} from "@tabler/icons-react"
import Link from "next/link"
import { signInWith, useLogin } from "@/features/apiStore"
import { LoginInput, loginSchema } from "@/features/auth/schemas"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "../ui/input-group"
import { useEffect, useState } from "react"
import { toast } from "sonner"

export function LoginForm({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const loginMutation = useLogin()
  const isLoading = loginMutation.isPending
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  })

  const [showPassword, setShowPassword] = useState(false)

  // Google/GitHub sign-in that failed comes back here as ?error=<code>.
  useEffect(() => {
    const url = new URL(window.location.href)
    const code = url.searchParams.get("error")
    if (!code) return
    toast.error(
      code === "account_not_linked"
        ? "This email already has a Notium account. Log in with your password first."
        : `Couldn't sign you in (${code.replaceAll("_", " ")}). Please try again.`
    )
    url.searchParams.delete("error")
    window.history.replaceState(null, "", url) // don't show it again on refresh
  }, [])

  // mutate (not mutateAsync): useLogin's callbacks handle success and errors.
  const handleLogin = (values: LoginInput) => loginMutation.mutate(values)

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Welcome back</CardTitle>
          <CardDescription>Login with your account</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(handleLogin)}>
            <FieldGroup className="gap-3">
              <Field className="grid grid-cols-2">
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
              <FieldSeparator className="mt-2 mb-1 *:data-[slot=field-separator-content]:bg-card">
                Or continue with
              </FieldSeparator>
              <Field className="gap-1">
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  placeholder="m@example.com"
                  {...register("email")}
                  required
                />
                {errors.email && (
                  <FieldDescription className="text-destructive">
                    {errors.email.message}
                  </FieldDescription>
                )}
              </Field>
              <Field className="gap-1">
                <div className="flex items-center">
                  <FieldLabel htmlFor="password">Password</FieldLabel>
                  <Link
                    href="/forgot-password"
                    className="ml-auto text-xs font-medium underline-offset-4 hover:underline"
                  >
                    Forgot your password?
                  </Link>
                </div>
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
              <Field>
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <IconLoader2 className="animate-spin" />
                      Logging In...
                    </>
                  ) : (
                    "Login"
                  )}
                </Button>
                <DemoButton />
                <FieldDescription className="text-center">
                  Don&apos;t have an account?{" "}
                  <Link href="/signup">Sign up</Link>
                </FieldDescription>
              </Field>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
