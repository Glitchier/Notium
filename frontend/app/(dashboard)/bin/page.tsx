import type { Metadata } from "next"
import { Suspense } from "react"
import { BinView } from "@/components/notes/bin-view"

export const metadata: Metadata = { title: "Bin" }

export default function BinPage() {
  return (
    <Suspense>
      <BinView />
    </Suspense>
  )
}
