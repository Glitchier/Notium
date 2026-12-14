import { type Binary, ObjectId } from "mongodb"
import { headers } from "next/headers"
import { auth, db } from "@/lib/auth"

// <img src="/files/<id>"> in a note. The login cookie comes along automatically, and only the
// person who uploaded the picture gets it: anyone else (or a wrong id) gets the same 404.
export async function GET(_req: Request, ctx: RouteContext<"/files/[id]">) {
  const { id } = await ctx.params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || !/^[0-9a-f]{24}$/.test(id))
    return new Response(null, { status: 404 })

  const image = await db
    .collection<{ user_id: string; mime: string; data: Binary }>("images")
    .findOne({ _id: new ObjectId(id), user_id: session.user.id })
  if (!image) return new Response(null, { status: 404 })

  return new Response(Buffer.from(image.data.buffer), {
    headers: {
      "Content-Type": image.mime,
      // A picture never changes (a new upload gets a new id), so the browser can keep it.
      // `private`: shared caches must not store one person's picture for others.
      "Cache-Control": "private, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'",
    },
  })
}
