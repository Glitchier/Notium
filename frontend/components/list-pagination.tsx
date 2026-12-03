"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect } from "react"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"

// Page numbers to show: always the first and last, plus the current one and its neighbours.
// 1 … 4 5 6 … 12
function pageList(page: number, pages: number): (number | "gap")[] {
  const keep = new Set([1, pages, page - 1, page, page + 1])
  const shown = [...keep]
    .filter((p) => p >= 1 && p <= pages)
    .sort((a, b) => a - b)
  return shown.flatMap((p, i) =>
    i > 0 && p - shown[i - 1] > 1 ? ["gap" as const, p] : [p]
  )
}

// shadcn Pagination driven by `?page=` in the URL, so Back/Refresh and shared links keep the page.
// Real links (Ctrl+click opens a new tab); a normal click navigates without a full reload.
export function ListPagination({
  total,
  pageSize,
}: {
  total: number
  pageSize: number
}) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const requested = Math.max(1, Number(params.get("page") ?? 1) || 1)
  const page = Math.min(requested, pages)

  const href = (p: number) => {
    const next = new URLSearchParams(params)
    if (p > 1) next.set("page", String(p))
    else next.delete("page")
    const s = next.toString()
    return s ? `${pathname}?${s}` : pathname
  }
  const go = (p: number) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return // let the browser open a new tab
    e.preventDefault()
    if (p >= 1 && p <= pages && p !== page) {
      router.push(href(p))
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }
  // Deleting the last item on the last page leaves you on a page that no longer exists: step back.
  const overflow = requested > pages
  useEffect(() => {
    if (overflow) router.replace(href(pages), { scroll: false })
  }, [overflow]) // eslint-disable-line react-hooks/exhaustive-deps -- only when it starts overflowing

  if (pages <= 1) return null
  const disabled = "pointer-events-none opacity-50"

  return (
    <Pagination className="mt-6">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href={href(page - 1)}
            onClick={go(page - 1)}
            aria-disabled={page <= 1}
            className={page <= 1 ? disabled : undefined}
          />
        </PaginationItem>
        {pageList(page, pages).map((p, i) =>
          p === "gap" ? (
            <PaginationItem key={`gap-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink
                href={href(p)}
                onClick={go(p)}
                isActive={p === page}
              >
                {p}
              </PaginationLink>
            </PaginationItem>
          )
        )}
        <PaginationItem>
          <PaginationNext
            href={href(page + 1)}
            onClick={go(page + 1)}
            aria-disabled={page >= pages}
            className={page >= pages ? disabled : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

// The current page from the URL, for the list's data request.
export function usePageParam() {
  return Math.max(1, Number(useSearchParams().get("page") ?? 1) || 1)
}
