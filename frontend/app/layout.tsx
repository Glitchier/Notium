import type { Metadata, Viewport } from "next"
import { Geist_Mono, Outfit } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site"
import { cn } from "@/lib/utils"
import { TooltipProvider } from "radix-ui/tooltip"
import { QueryProvider } from "@/components/query-provider"
import { Toaster } from "@/components/ui/sonner"

const outfit = Outfit({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // makes the preview image and canonical links absolute
  title: {
    default: "Notium: notes that answer your questions",
    template: "%s | Notium",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Notium",
  openGraph: { type: "website", siteName: "Notium", locale: "en_US" },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#131514" },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "antialiased",
        fontMono.variable,
        "font-sans",
        outfit.variable
      )}
    >
      <QueryProvider>
        {/* Browser extensions (ColorZilla, Grammarly) add attributes here before React loads. */}
        <body suppressHydrationWarning>
          <ThemeProvider>
            <TooltipProvider>{children}</TooltipProvider>
            <Toaster />
          </ThemeProvider>
        </body>
      </QueryProvider>
    </html>
  )
}
