"use client"

import { format } from "date-fns"
import { IconHistoryToggle } from "@tabler/icons-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { AIUsageMeter } from "@/components/ai/usage-meter"
import { ListPagination, usePageParam } from "@/components/list-pagination"
import { AI_HISTORY_PAGE_SIZE, useAIHistory } from "@/features/ai"

const LABELS: Record<string, string> = {
  summarize: "Summarize",
  improve: "Improve writing",
  explain: "Explain",
  title: "Suggest title",
  tags: "Suggest tags",
  translate: "Translate",
  ask: "Ask your notes",
  digest: "Weekly digest",
}

export function AIHistoryView() {
  const { data, isPending, error, refetch } = useAIHistory(usePageParam())

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">AI History</h1>
        <p className="text-sm text-muted-foreground">
          Every AI request you made in the last 90 days. Each one counts toward
          your daily limit.
        </p>
      </div>
      <div className="max-w-xs rounded-lg border p-2">
        <AIUsageMeter />
      </div>

      {isPending ? (
        <Skeleton className="h-64" />
      ) : error ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Couldn&apos;t load your AI history</EmptyTitle>
            <EmptyDescription>{error.message}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" onClick={() => refetch()}>
              Try again
            </Button>
          </EmptyContent>
        </Empty>
      ) : data.total === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <IconHistoryToggle />
            </EmptyMedia>
            <EmptyTitle>No AI requests yet</EmptyTitle>
            <EmptyDescription>
              Open a note and try the AI menu.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div>
          <div className="overflow-hidden rounded-xl border">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Action</TableHead>
                  <TableHead>When</TableHead>
                  <TableHead>Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.items.map((h) => (
                  <TableRow key={h.id}>
                    <TableCell>{LABELS[h.operation] ?? h.operation}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(h.created_at), "PPp")}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          h.status === "ok"
                            ? "secondary"
                            : h.status === "error"
                              ? "destructive"
                              : "outline"
                        }
                      >
                        {h.status === "ok"
                          ? "Done"
                          : h.status === "error"
                            ? "Failed"
                            : "In progress"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <ListPagination total={data.total} pageSize={AI_HISTORY_PAGE_SIZE} />
        </div>
      )}
    </div>
  )
}
