import type { Metadata } from "next"
import { AskNotes } from "@/components/ai/ask-notes"

export const metadata: Metadata = { title: "Ask your notes" }

export default function AskPage() {
  return <AskNotes />
}
