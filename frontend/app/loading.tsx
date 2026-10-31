import { Spinner } from "@/components/ui/spinner"

const loading = () => {
  return (
    <div className="flex min-h-screen w-full items-center justify-center gap-4">
      <Spinner className="size-20 text-primary" variant="infinite" />
    </div>
  )
}

export default loading
