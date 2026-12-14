// Shrink a picture in the browser, then store it (app/files/route.ts). Returns its /files/<id> URL.
// A 12 MP phone photo (~4 MB) becomes ~200–400 KB: fast to upload, and the free database lasts.
const MAX_SIDE = 1600

async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality))
  // Safari can't write WebP and quietly gives PNG instead: use JPEG there.
  const webp = await encode("image/webp", 0.82)
  return webp?.type === "image/webp"
    ? webp
    : ((await encode("image/jpeg", 0.85)) ?? file)
}

export async function uploadImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/"))
    throw new Error("That file isn't a picture.")
  let blob: Blob
  try {
    blob = await shrink(file)
  } catch {
    throw new Error("Couldn't read that picture. Try a JPEG, PNG or WebP.")
  }
  const body = new FormData()
  body.append("file", blob, "picture")
  const res = await fetch("/files", { method: "POST", body })
  const data = (await res.json().catch(() => ({}))) as {
    url?: string
    detail?: string
  }
  if (!res.ok || !data.url)
    throw new Error(data.detail ?? `Upload failed (${res.status})`)
  return data.url
}
