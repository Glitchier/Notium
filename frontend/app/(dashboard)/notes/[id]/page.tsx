import type { Metadata } from "next"
import { NotePage } from "@/components/notes/note-page"

export const metadata: Metadata = { title: "Note" }

// Next 16: params is a Promise.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <NotePage id={id} />
}
