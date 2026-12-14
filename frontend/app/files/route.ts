import { Binary } from "mongodb"
import { headers } from "next/headers"
import { auth, db } from "@/lib/auth"

// Upload a picture for a note. The browser shrinks it first (lib/upload-image.ts), so 2 MB is plenty,
// and it stays well under Vercel's 4.5 MB request limit.
const MAX_BYTES = 2 * 1024 * 1024
// The free database has 512 MB for everything: cap each person's pictures.
const MAX_TOTAL_PER_USER = 50 * 1024 * 1024

// Trust the file's first bytes, not its name or the browser's label. No SVG: it can carry scripts.
function imageType(b: Uint8Array): string | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg"
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    return "image/png"
  const ascii = (from: number, to: number) =>
    String.fromCharCode(...b.slice(from, to))
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp"
  return null
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session)
    return Response.json({ detail: "Not signed in" }, { status: 401 })

  const file = (await request.formData()).get("file")
  if (!(file instanceof File))
    return Response.json({ detail: "No file sent" }, { status: 400 })
  if (file.size > MAX_BYTES)
    return Response.json(
      { detail: "Picture is too large (max 2 MB)" },
      { status: 413 }
    )

  const bytes = new Uint8Array(await file.arrayBuffer())
  const mime = imageType(bytes)
  if (!mime)
    return Response.json(
      { detail: "Only JPEG, PNG or WebP pictures" },
      { status: 415 }
    )

  const userId = session.user.id
  const [used] = await db
    .collection("images")
    .aggregate<{ total: number }>([
      { $match: { user_id: userId } },
      { $group: { _id: null, total: { $sum: "$size" } } },
    ])
    .toArray()
  if ((used?.total ?? 0) + bytes.length > MAX_TOTAL_PER_USER)
    return Response.json(
      { detail: "You've used your 50 MB of picture space" },
      { status: 413 }
    )

  // ponytail: pictures removed from a note (or in notes deleted forever) are kept; a cleanup that
  // deletes pictures no note mentions can come later if space becomes a problem.
  const { insertedId } = await db.collection("images").insertOne({
    user_id: userId,
    mime,
    size: bytes.length,
    data: new Binary(bytes),
    created_at: new Date(),
  })
  return Response.json(
    { url: `/files/${insertedId.toHexString()}` },
    { status: 201 }
  )
}
