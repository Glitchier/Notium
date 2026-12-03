import { BoardEditor } from "@/components/whiteboard/board-editor"

export default async function BoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <BoardEditor id={id} />
}
