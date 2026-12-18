"use client"

import { useEffect, useRef, useState } from "react"
import { motion, useInView, useScroll, useTransform } from "motion/react"
import {
  IconArchive,
  IconBackground,
  IconFileStar,
  IconFolderOpen,
  IconNotebook,
  IconPlus,
  IconSearch,
  IconSparkles,
  IconVectorBezier2,
} from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { NOTES, NoteCard } from "./notes"

const QUESTIONS = [
  {
    tab: "Breakfast",
    ask: "What could I have for breakfast?",
    answer:
      "Overnight oats with fruit and honey. Your masala chai would go well with it.",
    sources: ["oats", "chai"],
  },
  {
    tab: "Packing",
    ask: "What do I still need to pack?",
    answer:
      "The first-aid kit and your water bottle. The jacket and power bank are done.",
    sources: ["packing"],
  },
  {
    tab: "Work",
    ask: "What are we trying to ship?",
    answer:
      "AI search for everyone. Autosave and version history are being worked on now.",
    sources: ["roadmap", "standup"],
  },
]

const MENU = [
  { icon: IconNotebook, name: "All Notes" },
  { icon: IconVectorBezier2, name: "Whiteboard" },
  { icon: IconFileStar, name: "Favorites" },
  { icon: IconFolderOpen, name: "Folders" },
  { icon: IconArchive, name: "Archive" },
]

const COLUMNS = [
  ["oats", "standup", "sketch"],
  ["roadmap", "packing", "chai"],
]
const BEHIND = ["jwt", "books", "budget"] // sit behind the Ask card

// The app itself is the hero picture. It lies back, and stands up as you scroll to it.
export function HeroWindow() {
  const ref = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const inView = useInView(card, { amount: 0.6 })
  // The first question waits until the card is on screen, then never pauses again.
  const started = useInView(card, { amount: 0.6, once: true })
  const [active, setActive] = useState(0)
  const [auto, setAuto] = useState(true)

  // Plays each question once, then rests. Choosing one yourself stops it.
  useEffect(() => {
    if (!inView || !auto || active === QUESTIONS.length - 1) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setTimeout(() => setActive(active + 1), 6500)
    return () => clearTimeout(t)
  }, [inView, auto, active])

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "start 0.18"],
  })
  const rotateX = useTransform(scrollYProgress, [0.2, 1], [24, 0])
  const scale = useTransform(scrollYProgress, [0.2, 1], [0.93, 1])
  const lift = useTransform(scrollYProgress, [0.2, 1], [70, 0])

  const { ask, answer, sources } = QUESTIONS[active]
  const typing = ask.length * 26 // ms

  return (
    <div
      ref={ref}
      className="land-rise relative mx-auto max-w-6xl [animation-delay:320ms] [perspective:1600px]"
    >
      <motion.div style={{ rotateX, scale }} className="origin-bottom">
        <div
          aria-hidden
          className="flex overflow-hidden rounded-2xl border bg-sidebar shadow-[0_0_0_6px_color-mix(in_oklch,var(--foreground)_4%,transparent),0_50px_90px_-40px_rgb(0_30_20/0.35)] select-none md:h-[36rem]"
        >
          <div className="hidden w-48 shrink-0 flex-col gap-1 p-3 text-[0.8125rem] md:flex">
            <span className="mb-4 flex items-center gap-2 px-2 pt-1 text-sm font-medium">
              <span className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
                <IconBackground className="size-3.5" />
              </span>
              Notium
            </span>
            {MENU.map(({ icon: Icon, name }, i) => (
              <span
                key={name}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground",
                  i === 0 && "bg-primary font-medium text-primary-foreground"
                )}
              >
                <Icon className="size-4" /> {name}
              </span>
            ))}
            <span className="mt-4 flex items-center gap-2 px-2 py-1.5 text-muted-foreground">
              <IconSparkles className="size-4" /> Ask your notes
            </span>
          </div>

          <div className="min-w-0 flex-1 bg-background p-4 sm:p-5 md:m-2 md:ml-0 md:rounded-xl md:border">
            <div className="flex items-center justify-between gap-3">
              <span className="text-lg font-medium">All Notes</span>
              <span className="flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">
                <IconPlus className="size-3.5" /> New note
              </span>
            </div>
            <span className="mt-3 flex h-8 max-w-64 items-center gap-2 rounded-md border px-2.5 text-xs text-muted-foreground">
              <IconSearch className="size-3.5" /> Search…
            </span>
            <div className="mt-4 grid grid-cols-2 items-start gap-3 pb-24 md:grid-cols-3 md:pb-0">
              {COLUMNS.map((column) => (
                <div key={column[0]} className="flex flex-col gap-3">
                  {column.map((id) => (
                    <NoteCard
                      key={id}
                      id={id}
                      source={sources.indexOf(id) + 1}
                    />
                  ))}
                </div>
              ))}
              <div className="hidden flex-col gap-3 md:flex">
                {BEHIND.map((id) => (
                  <NoteCard key={id} id={id} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* The Ask card floats in front of the window, so the two read as layers. */}
      <motion.div
        ref={card}
        style={{ y: lift }}
        className="relative z-10 mx-3 -mt-20 rounded-2xl border bg-popover p-5 text-left shadow-[0_30px_70px_-24px_rgb(0_30_20/0.45)] md:absolute md:-right-4 md:-bottom-10 md:mx-0 md:mt-0 md:w-[25rem] xl:-right-10"
      >
        <div
          role="group"
          aria-label="Example questions"
          className="mb-4 flex gap-1 rounded-lg bg-muted p-1"
        >
          {QUESTIONS.map((q, i) => (
            <button
              key={q.tab}
              type="button"
              aria-pressed={i === active}
              onClick={() => {
                setAuto(false)
                setActive(i)
              }}
              className="h-8 flex-1 cursor-pointer rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-background aria-pressed:font-medium aria-pressed:text-foreground aria-pressed:shadow-sm"
            >
              {q.tab}
            </button>
          ))}
        </div>
        <div
          key={active}
          aria-live="polite"
          className={cn(!started && "land-wait")}
        >
          <p className="flex items-start gap-2.5 font-medium">
            <IconSparkles className="mt-0.5 size-5 shrink-0 text-primary" />
            <span
              className="land-type"
              style={{
                animationDuration: `${typing}ms`,
                animationTimingFunction: `steps(${ask.length})`,
              }}
            >
              {ask}
            </span>
          </p>
          {/* Room for three lines, so a longer answer never changes the card's height. */}
          <p className="mt-3 min-h-18 leading-relaxed text-muted-foreground">
            {answer.split(" ").map((word, i) => (
              <span
                key={i}
                className="land-word"
                style={{ animationDelay: `${typing + 500 + i * 45}ms` }}
              >
                {word}{" "}
              </span>
            ))}
          </p>
          <div className="mt-4 flex min-h-7 flex-wrap gap-2 text-xs">
            {sources.map((id, i) => (
              <span
                key={id}
                className="land-word flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 text-foreground"
                style={{ animationDelay: `${typing + 1500 + i * 120}ms` }}
              >
                <span className="grid size-4.5 place-items-center rounded-full bg-primary text-[0.6875rem] font-medium text-primary-foreground">
                  {i + 1}
                </span>
                {NOTES[id].title}
              </span>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}
