import type { Metadata } from "next"
import { BoardEditor } from "@/components/whiteboard/board-editor"

export const metadata: Metadata = { title: "Whiteboard" }

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <BoardEditor id={id} />
}
