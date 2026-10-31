"use client"

import * as React from "react"

import { NavMain } from "@/components/nav-main"
import { NavAI } from "@/components/nav-projects"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  IconBackground,
  IconNotebook,
  IconFileStar,
  IconHistory,
  IconFolderOpen,
  IconSparkles,
  IconHistoryToggle,
  IconTrash,
  IconPresentation,
} from "@tabler/icons-react"
import { NavOthers } from "./nav-others"
import Link from "next/link"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      title: "All Notes",
      url: "/",
      icon: <IconNotebook />,
      isActive: true,
    },
    {
      title: "White Board",
      url: "/whiteboard",
      icon: <IconPresentation />,
    },
    {
      title: "Favorites",
      url: "/favorites",
      icon: <IconFileStar />,
    },
    {
      title: "Recents",
      url: "/recents",
      icon: <IconHistory />,
    },
    {
      title: "Folders",
      url: "/folders",
      icon: <IconFolderOpen />,
    },
  ],
  projects: [
    {
      name: "AI Assistant",
      url: "/ai-assistant",
      icon: <IconSparkles />,
    },
    {
      name: "AI History",
      url: "/ai-history",
      icon: <IconHistoryToggle />,
    },
  ],
  others: [
    {
      name: "Bin",
      url: "/bin",
      icon: <IconTrash />,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-primary text-white">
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
        <NavMain items={data.navMain} />
        <NavAI projects={data.projects} />
      </SidebarContent>
      <SidebarFooter>
        <NavOthers items={data.others} />
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
