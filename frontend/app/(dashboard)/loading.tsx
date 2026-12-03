import { Skeleton } from "@/components/ui/skeleton"

// Shown in the main area the moment you click a page, until that page is ready.
// The short fade-in delay means fast pages never flash it.
export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex animate-in flex-col gap-6 delay-150 duration-300 fill-mode-backwards fade-in motion-reduce:animate-none"
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    </div>
  )
}
