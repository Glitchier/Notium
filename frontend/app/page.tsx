import type { Metadata } from "next"
import Link from "next/link"
import { IconBackground } from "@tabler/icons-react"
import { DemoButton } from "@/components/demo-button"
import { LoginButton, StartButton } from "@/components/landing/auth-buttons"
import { Fan } from "@/components/landing/fan"
import { HeroScraps } from "@/components/landing/hero-scraps"
import { HeroWindow } from "@/components/landing/hero-window"
import { Kinds } from "@/components/landing/kinds"
import { Layers } from "@/components/landing/layers"
import { ThemeToggle } from "@/components/ThemeToggle"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site"
import "@/components/landing/landing.css"

export const metadata: Metadata = { alternates: { canonical: "/" } }

// What search engines read to understand this is a free web app.
const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Notium",
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
}

const questions = [
  {
    q: "Is it really free?",
    a: "Yes. There's no paid plan and no card to enter. AI has a daily limit for each person, and the app shows how much you have left.",
  },
  {
    q: "What does the AI see?",
    a: "Your note text goes to Google Gemini, to make it searchable by meaning and to answer when you use an AI feature. Answers draw on your own notes, never on anyone else's.",
  },
  {
    q: "What if I delete something by mistake?",
    a: "Deleted notes wait in the Bin for 30 days. Earlier versions of a note are kept for 90, so you can take back an edit too.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. Notium runs in the browser on your phone, tablet and computer. Sign in and your notes are there.",
  },
]

const h2 =
  "text-4xl leading-[1.08] font-medium tracking-[-0.03em] text-balance sm:text-5xl"
const wrap = "mx-auto max-w-6xl px-5 sm:px-8"

export default function LandingPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header className="sticky top-0 z-50 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className={`${wrap} flex h-16 items-center gap-8`}>
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-medium"
          >
            <span className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
              <IconBackground className="size-4" />
            </span>
            Notium
          </Link>
          <nav
            aria-label="Page sections"
            className="hidden gap-6 text-sm text-muted-foreground md:flex"
          >
            <a href="#features" className="hover:text-foreground">
              Features
            </a>
            <a href="#how" className="hover:text-foreground">
              How it works
            </a>
            <a href="#questions" className="hover:text-foreground">
              Questions
            </a>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <LoginButton variant="ghost" />
            <StartButton className="h-9 px-3.5 max-[379px]:hidden" />
          </div>
        </div>
      </header>

      {/* clip, not hidden: "hidden" would break the sticky scene */}
      <main className="overflow-x-clip">
        <section className="relative isolate px-4 pt-16 pb-24 text-center sm:px-8 sm:pt-20 sm:pb-36">
          <div aria-hidden className="land-sky absolute inset-0 -z-10">
            <i />
            <i />
          </div>
          <HeroScraps />
          <h1 className="land-rise text-[clamp(2.75rem,6.6vw,5.25rem)] leading-[1.02] font-medium tracking-[-0.04em]">
            Write it down.
            <br />
            <span className="relative inline-block">
              <svg
                aria-hidden
                viewBox="0 0 400 40"
                preserveAspectRatio="none"
                className="land-stroke absolute -inset-x-[2%] bottom-[2%] -z-10 h-[38%] w-[104%] fill-chart-1/70 dark:fill-chart-4"
              >
                <path d="M5 17C70 9 160 6 238 7c62 1 118 0 157 4 4 6 1 14 3 21-58-3-120-4-186-2-70 2-140 3-206 8-3-7 2-13-1-21Z" />
              </svg>
              Ask for it later.
            </span>
          </h1>
          <p className="land-rise mx-auto mt-6 max-w-[50ch] text-lg leading-relaxed text-balance text-foreground/70 [animation-delay:120ms] sm:text-xl">
            Notium keeps your notes, checklists and drawings together, then
            answers questions from what you wrote, with the source beside every
            answer.
          </p>
          <div className="land-rise mt-8 mb-6 flex flex-wrap justify-center gap-3 [animation-delay:220ms] sm:mb-0">
            <StartButton className="h-12 px-6 text-base shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_20px_-10px_rgb(0_110_70/0.7)]" />
            <DemoButton className="h-12 px-6 text-base" />
          </div>
          <HeroWindow />
        </section>

        <section
          id="features"
          aria-labelledby="features-title"
          className={`${wrap} scroll-mt-16 py-16 sm:py-24`}
        >
          <div className="mb-10 grid items-end gap-x-12 gap-y-4 sm:mb-14 md:grid-cols-2">
            <h2 id="features-title" className={h2}>
              Not every thought is a paragraph
            </h2>
            <p className="max-w-[48ch] text-lg leading-relaxed text-pretty text-muted-foreground">
              So there are four ways to keep one. Each has its own editor, and
              all of them live in the same notebook. Go on, play with these.
            </p>
          </div>
          <Kinds />
        </section>

        <section
          id="how"
          aria-labelledby="how-title"
          className={`${wrap} scroll-mt-16 py-16 sm:py-24 lg:py-8`}
        >
          <Layers />
        </section>

        <section
          id="questions"
          aria-labelledby="questions-title"
          className={`${wrap} grid scroll-mt-16 gap-x-16 gap-y-8 py-16 sm:py-28 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]`}
        >
          <h2 id="questions-title" className={h2}>
            Good things to ask before you start
          </h2>
          <Accordion type="single" collapsible defaultValue="0">
            {questions.map((item, i) => (
              <AccordionItem key={item.q} value={String(i)}>
                <AccordionTrigger className="items-center py-5 text-lg font-medium">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="max-w-[58ch] pb-6 text-base leading-relaxed text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <section className="overflow-hidden border-t bg-muted/40 pt-20 text-center sm:pt-28">
          <div className="px-5">
            <h2 className="text-[clamp(2.5rem,6vw,4.75rem)] leading-[1.04] font-medium tracking-[-0.04em]">
              Start with one note
            </h2>
            <p className="mx-auto mt-4 max-w-[44ch] text-lg text-pretty text-muted-foreground">
              Sign up free with your email, Google or GitHub. The rest can wait
              until you need to remember it.
            </p>
            <StartButton className="mt-8 mb-6 h-12 px-6 text-base shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_10px_20px_-10px_rgb(0_110_70/0.7)]" />
          </div>
          <Fan />
        </section>
      </main>

      <footer className="border-t">
        <div
          className={`${wrap} flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-6 text-sm text-muted-foreground`}
        >
          <span>Notium, an AI-powered notes app</span>
          <span className="flex gap-5">
            <Link href="/login" className="hover:text-foreground">
              Log in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Sign up
            </Link>
          </span>
        </div>
      </footer>
    </>
  )
}
