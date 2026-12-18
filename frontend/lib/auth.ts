import { betterAuth } from "better-auth"
import {
  APIError,
  createAuthMiddleware,
  getSessionFromCtx,
} from "better-auth/api"
import { mongodbAdapter } from "better-auth/adapters/mongodb"
import { jwt } from "better-auth/plugins"
import { nextCookies } from "better-auth/next-js"
import { MongoClient } from "mongodb"
import { after } from "next/server"
import { CLOSED_IN_DEMO, DEMO } from "./demo"
import { escapeHtml, sendEmail } from "./email"

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not set. Check .env")
}

function getMongoClient() {
  if (process.env.NODE_ENV === "development") {
    const globalWithMongo = global as typeof globalThis & {
      _mongoClient?: MongoClient
    }
    if (!globalWithMongo._mongoClient) {
      globalWithMongo._mongoClient = new MongoClient(process.env.MONGODB_URI!)
    }
    return globalWithMongo._mongoClient
  }
  return new MongoClient(process.env.MONGODB_URI!)
}

const client = getMongoClient()
export const db = client.db() // also used by app/files (note pictures)

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      if (user.email === DEMO.email) return // not a real inbox: it would only bounce
      await sendEmail(
        user.email,
        "Reset your Notium password",
        `<p>Hi ${escapeHtml(user.name || "")},</p>
         <p><a href="${url}">Reset your password</a>. The link expires in 1 hour.</p>
         <p>Didn't ask for this? Ignore this email. Your password hasn't changed.</p>`
      )
    },
    // People reset passwords because they think someone else is in their account: kick everyone out.
    revokeSessionsOnPasswordReset: true,
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url: link }) => {
      // Verifying signs you in, so land in the app. (The default, "/", is the landing page.)
      const verify = new URL(link)
      verify.searchParams.set("callbackURL", "/notes")
      const url = escapeHtml(verify.href)
      await sendEmail(
        user.email,
        "Verify your email for Notium",
        `<p>Hi ${escapeHtml(user.name || "")},</p><p>Click the link below to verify your email address:</p><p><a href="${url}">${url}</a></p><p>This link expires in 1 hour.</p>`
      )
    },
  },
  // Enforced here, not only in the UI: anyone can call these addresses directly.
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!CLOSED_IN_DEMO.test(ctx.path)) return
      const session = await getSessionFromCtx(ctx)
      if (session?.user.email === DEMO.email)
        throw new APIError("FORBIDDEN", {
          message: "The demo account can't be changed.",
        })
    }),
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    // Every page and token request checks the session. A signed 5-minute cookie answers that
    // without a database trip. Trade-off: a session revoked in Settings stays usable for up to 5 min.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  // Counters in MongoDB, so the limit holds across every serverless instance.
  rateLimit: {
    enabled: true,
    storage: "database",
    // Reading your own session/token runs on every page and API call; counting it costs a database
    // trip each time and protects nothing. Sign-in, sign-up and email sending stay limited.
    customRules: { "/get-session": false, "/token": false },
  },
  advanced: {
    // Emails send after the response, so "forgot password" is equally fast for real and fake emails.
    backgroundTasks: { handler: (promise) => after(promise) },
  },

  plugins: [
    jwt({
      jwt: {
        expirationTime: "15m",
        definePayload: ({ user }) => ({ email: user.email, name: user.name }),
      },
    }),
    nextCookies(),
  ],

  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID as string,
      clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
    },
  },

  // No `trustedProviders`: that setting SKIPS the provider's email-verified check (guide 03, step 5).
  account: { accountLinking: { enabled: true } },
})
