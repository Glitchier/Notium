"use client"

import { IconSparkles } from "@tabler/icons-react"
import { Progress } from "@/components/ui/progress"
import { useAIUsage } from "@/features/ai"

// "12 / 30 today" in the sidebar. Hidden until the AI backend answers.
export function AIUsageMeter() {
  const { data } = useAIUsage()
  if (!data) return null
  const full = data.used >= data.limit

  return (
    <div className="flex flex-col gap-1.5 px-2 py-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1">
          <IconSparkles className="size-3.5" /> AI today
        </span>
        <span className={full ? "font-medium text-destructive" : undefined}>
          {data.used} / {data.limit}
        </span>
      </div>
      <Progress value={Math.min(100, (data.used / data.limit) * 100)} aria-label="AI usage today" />
    </div>
  )
}
