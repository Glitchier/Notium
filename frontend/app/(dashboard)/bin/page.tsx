import { Suspense } from "react"
import { BinView } from "@/components/notes/bin-view"

export default function BinPage() {
  return (
    <Suspense>
      <BinView />
    </Suspense>
  )
}
