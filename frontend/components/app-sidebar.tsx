"use client"

import * as React from "react"
import Link from "next/link"
import {
  IconArchive,
  IconBackground,
  IconFileStar,
  IconFolderOpen,
  IconHistoryToggle,
  IconNotebook,
  IconSparkles,
  IconTrash,
  IconVectorBezier2,
} from "@tabler/icons-react"
import { NavMain, type NavItem } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { AIUsageMeter } from "@/components/ai/usage-meter"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const notes: NavItem[] = [
  { title: "All Notes", url: "/notes", icon: <IconNotebook /> },
  { title: "Whiteboard", url: "/whiteboard", icon: <IconVectorBezier2 /> },
  { title: "Favorites", url: "/favorites", icon: <IconFileStar /> },
  { title: "Folders", url: "/folders", icon: <IconFolderOpen /> },
  { title: "Archive", url: "/archive", icon: <IconArchive /> },
]

const ai: NavItem[] = [
  { title: "Ask your notes", url: "/ai-assistant", icon: <IconSparkles /> },
  { title: "AI History", url: "/ai-history", icon: <IconHistoryToggle /> },
]

const others: NavItem[] = [{ title: "Bin", url: "/bin", icon: <IconTrash /> }]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/notes">
                <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                  <IconBackground className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">Notium</span>
                  <span className="text-xs text-muted-foreground">
                    AI Powered Notes
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain label="Notes" items={notes} />
        <NavMain label="AI" items={ai} />
      </SidebarContent>
      <SidebarFooter>
        <AIUsageMeter />
        <NavMain items={others} />
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  )
}
