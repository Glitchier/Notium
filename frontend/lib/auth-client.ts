import { createAuthClient } from "better-auth/react"

// Same origin as the app, so Better Auth uses the current URL. No env var needed.
export const authClient = createAuthClient()
