import type { Metadata } from "next"
import { AIHistoryView } from "@/components/ai/ai-history-view"

export const metadata: Metadata = { title: "AI History" }

export default function AIHistoryPage() {
  return <AIHistoryView />
}
