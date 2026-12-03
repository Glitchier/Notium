// The JWT lives in memory only: never localStorage, where injected scripts could read it.
let cachedToken: string | null = null
let cachedUntil = 0
// Several lists load at once on a page: they all wait for ONE token request instead of each sending its own.
let pending: Promise<string> | null = null
let generation = 0 // bumped on logout, so a token that arrives afterwards isn't kept

async function fetchToken(gen: number) {
  const res = await fetch("/api/auth/token") // same origin: the session cookie goes along
  if (!res.ok) throw new ApiError(401, "Not signed in")
  const { token } = (await res.json()) as { token: string }
  if (gen === generation) {
    cachedToken = token
    cachedUntil = Date.now() + 14 * 60 * 1000 // the JWT lives 15 min; refresh a minute early
  }
  return token
}

async function getToken(forceRefresh = false) {
  if (!forceRefresh && cachedToken && Date.now() < cachedUntil) return cachedToken
  if (!forceRefresh && pending) return pending
  const request = fetchToken(generation)
  pending = request
  try {
    return await request
  } finally {
    if (pending === request) pending = null
  }
}

export function clearApiToken() {
  generation++
  cachedToken = null
  cachedUntil = 0
  pending = null
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message)
  }
}

// Raw Response: use for streaming. Same origin, so no CORS and no API URL to configure.
export async function apiResponse(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const send = async (forceRefresh: boolean) =>
    fetch(`/api${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init.headers,
        Authorization: `Bearer ${await getToken(forceRefresh)}`,
      },
    })

  let res = await send(false)
  if (res.status === 401) res = await send(true) // expired early or keys rotated: retry once
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { detail?: unknown }
    const rid = res.headers.get("X-Request-ID")
    const message =
      typeof body.detail === "string"
        ? body.detail
        : res.status >= 500
          ? `Something went wrong${rid ? ` (ref ${rid})` : ""}`
          : `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }
  return res
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await apiResponse(path, init)
  return (res.status === 204 ? undefined : await res.json()) as T
}

// Turns { q: "x", page: 2, tag: undefined } into "?q=x&page=2".
export function toQuery(params: Record<string, string | number | boolean | undefined | null>) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") sp.set(k, String(v))
  }
  const s = sp.toString()
  return s ? `?${s}` : ""
}
