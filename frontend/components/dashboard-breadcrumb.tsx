"use client"

import { usePathname } from "next/navigation"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "./ui/breadcrumb"
import Link from "next/link"

const names: Record<string, string> = {
  favorites: "Favorites",
  folders: "Folders",
  archive: "Archive",
  notes: "Note",
  "ai-assistant": "Ask your notes",
  "ai-history": "AI History",
  whiteboard: "Whiteboard",
  bin: "Bin",
  settings: "Settings",
}

const DashboardBreadcrumb = () => {
  const pathname = usePathname()
  const page = pathname.split("/")[1]

  if (pathname === "/notes") {
    return (
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>All Notes</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    )
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem className="hidden md:block">
          <BreadcrumbLink asChild>
            <Link href="/notes">All Notes</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator className="hidden md:block" />
        <BreadcrumbItem>
          <BreadcrumbPage>{names[page] ?? page}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )
}

export default DashboardBreadcrumb
