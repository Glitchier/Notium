import type { Metadata } from "next"
import { BoardsView } from "@/components/whiteboard/boards-view"

export const metadata: Metadata = { title: "Whiteboard" }

export default function WhiteboardPage() {
  return <BoardsView />
}
