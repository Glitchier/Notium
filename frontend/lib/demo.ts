// The shared demo account. This login is public on purpose: "Try the demo" uses it.
// Keep it the same as backend/app/demo.py, which creates and resets the account.
export const DEMO = {
  email: "demo@notium.example",
  password: "notium-demo",
}

// Everything that manages the account or lists who is signed in: /change-password, /link-social,
// /revoke-sessions, /list-sessions... Closed in the demo, so one visitor can't lock out the others
// or see their IP addresses. Signing in and out, and notes, work as normal.
export const CLOSED_IN_DEMO =
  /^\/(change|set|update|delete|link|unlink|list|revoke)-/
