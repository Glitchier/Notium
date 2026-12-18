"use client"

import { useEffect, useRef, useState } from "react"
import {
  AnimatePresence,
  motion,
  useInView,
  useScroll,
  useTransform,
} from "motion/react"
import {
  IconArrowBackUp,
  IconCheck,
  IconEraser,
  IconWand,
} from "@tabler/icons-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

// One tile per kind of note: a working piece of the app on top, one sentence below.
export function Kinds() {
  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-12">
      <Tile
        className="lg:col-span-7"
        name="Write"
        text="A clean editor that saves as you type. When a note comes out rough, AI tidies it up, and you can always undo."
      >
        <WriteScene />
      </Tile>
      <Tile
        className="lg:col-span-5"
        name="Tick off"
        text="Checklists get their own editor. Finished items slide to the bottom, out of your way."
      >
        <TickScene />
      </Tile>
      <Tile
        className="lg:col-span-5"
        name="Add a picture"
        text="Start a note from a photo, or add up to ten. The first becomes its cover."
      >
        <PictureScene />
      </Tile>
      <Tile
        className="lg:col-span-7"
        name="Draw"
        text="A full whiteboard for ideas that don't fit in sentences. Try the pen: this one is real."
      >
        <DrawScene />
      </Tile>
    </div>
  )
}

function Tile({
  name,
  text,
  className,
  children,
}: {
  name: string
  text: string
  className: string
  children: React.ReactNode
}) {
  return (
    <article
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border bg-card",
        className
      )}
    >
      <div className="relative h-80 overflow-hidden border-b bg-muted/40 sm:h-88">
        {children}
      </div>
      <div className="p-6 sm:p-7">
        <h3 className="text-xl font-medium tracking-[-0.015em]">{name}</h3>
        <p className="mt-1.5 max-w-[54ch] leading-relaxed text-pretty text-muted-foreground">
          {text}
        </p>
      </div>
    </article>
  )
}

const sheet =
  "rounded-xl border bg-background shadow-[0_24px_50px_-28px_rgb(0_30_20/0.35)]"

// Rough words on the left, what AI turns them into on the right.
const EDITS = [
  ["mtg w/", "Met with"],
  ["sara", "Sara"],
  ["re", "about the"],
  ["launch!!", "launch."],
  ["copy due", "Is the copy due"],
  ["fri??", "Friday?"],
  ["ask devs abt", "Ask the developers about"],
  ["load time", "load time."],
]

function WriteScene() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.7 })
  const [tidy, setTidy] = useState(false)
  useEffect(() => {
    if (!seen) return
    const t = setTimeout(() => setTidy(true), 1200)
    return () => clearTimeout(t)
  }, [seen])

  return (
    <div
      ref={ref}
      className={cn(
        sheet,
        "absolute inset-x-5 top-6 h-96 sm:inset-x-10 sm:top-9"
      )}
    >
      <div className="flex h-13 items-center justify-between border-b px-4">
        <span className="text-sm font-medium">Launch meeting</span>
        <Button variant="outline" size="sm" onClick={() => setTidy(!tidy)}>
          {tidy ? <IconArrowBackUp /> : <IconWand className="text-primary" />}
          {tidy ? "Undo" : "Improve writing"}
        </Button>
      </div>
      <p className="flex flex-wrap gap-x-[0.28em] gap-y-1 p-5 text-xl leading-snug sm:p-6 sm:text-2xl">
        {EDITS.map(([rough, clean], i) => (
          <motion.span
            key={rough}
            layout="position"
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 28,
              delay: i * 0.05,
            }}
            className="relative inline-block"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={tidy ? clean : rough}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, delay: i * 0.05 }}
                className={cn("inline-block", !tidy && "text-muted-foreground")}
              >
                {tidy ? clean : rough}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        ))}
      </p>
    </div>
  )
}

function TickScene() {
  const ref = useRef<HTMLDivElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.7 })
  const [items, setItems] = useState([
    { text: "First-aid kit", done: false },
    { text: "Water bottle", done: false },
    { text: "Snacks", done: false },
    { text: "Warm jacket", done: true },
  ])
  const flip = (text: string) =>
    setItems((all) =>
      all.map((i) => (i.text === text ? { ...i, done: !i.done } : i))
    )
  useEffect(() => {
    if (!seen) return
    const t = setTimeout(
      () =>
        setItems((all) =>
          all.map((i) => (i.text === "Water bottle" ? { ...i, done: true } : i))
        ),
      1600
    )
    return () => clearTimeout(t)
  }, [seen])

  const done = items.filter((i) => i.done)
  const sorted = [...items.filter((i) => !i.done), ...done]
  return (
    <div
      ref={ref}
      className={cn(sheet, "absolute inset-x-5 top-6 sm:inset-x-10 sm:top-9")}
    >
      <div className="flex h-13 items-center justify-between border-b px-4 text-sm">
        <span className="font-medium">Mountain trip</span>
        <span className="flex items-center gap-2 text-muted-foreground tabular-nums">
          {done.length} of {items.length}
          <svg
            viewBox="0 0 20 20"
            className="size-5 -rotate-90"
            fill="none"
            strokeWidth="3"
            aria-hidden
          >
            <circle cx="10" cy="10" r="8" className="stroke-border" />
            <motion.circle
              cx="10"
              cy="10"
              r="8"
              className="stroke-primary"
              initial={false}
              animate={{ pathLength: done.length / items.length }}
            />
          </svg>
        </span>
      </div>
      <ul className="p-2">
        {sorted.map((item) => (
          <motion.li
            key={item.text}
            layout="position"
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
          >
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done}
              onClick={() => flip(item.text)}
              className="flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-2.5 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-[6px] border border-muted-foreground/50 transition-colors",
                  item.done &&
                    "border-primary bg-primary text-primary-foreground"
                )}
              >
                <motion.span
                  initial={false}
                  animate={{ scale: item.done ? 1 : 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                >
                  <IconCheck className="size-3.5" stroke={3.5} />
                </motion.span>
              </span>
              <span
                className={cn(
                  "transition-colors",
                  item.done && "text-muted-foreground line-through"
                )}
              >
                {item.text}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>
    </div>
  )
}

// The sun rises and the ridges drift apart as the tile scrolls past.
function PictureScene() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  })
  const sun = useTransform(p, [0.1, 0.55], [130, 0])
  const far = useTransform(p, [0, 1], [34, -14])
  const mid = useTransform(p, [0, 1], [18, -8])
  return (
    <div
      ref={ref}
      aria-hidden
      className={cn(
        sheet,
        "absolute inset-x-5 top-6 overflow-hidden sm:inset-x-10 sm:top-9"
      )}
    >
      <svg viewBox="0 0 400 210" className="block w-full bg-[#f6dcc4]">
        <motion.circle
          cx="276"
          cy="66"
          r="24"
          className="fill-[#ee8a54]"
          style={{ y: sun }}
        />
        <motion.path
          style={{ y: far }}
          d="M-5 160 62 96l34 26 62-72 58 64 36-30 60 56 38-22 60 52v90H-5Z"
          className="fill-[#b4bfca]"
        />
        <motion.path
          style={{ y: mid }}
          d="M-5 186 84 122l70 50 84-58 78 62 89-42v90H-5Z"
          className="fill-[#8fa3b5]"
        />
        <path
          d="M-5 196c100-26 230 8 410-18v40H-5Z"
          className="fill-[#3f5266]"
        />
      </svg>
      <div className="px-4 py-3.5">
        <p className="text-sm font-medium">First morning at camp</p>
        <p className="text-sm text-muted-foreground">Up at 5:40. Worth it.</p>
      </div>
    </div>
  )
}

const DOODLE = [
  "M350 92c-38-2-62 24-60 54 2 22 19 32 23 52h56c4-20 22-30 24-53 2-31-17-52-43-53",
  "M314 213l52-1M320 227l40-1M331 240h19",
  "M324 154c5-11 12-11 15 0s11 11 16-1M339 196l-1-32",
  "M340 66V48M284 88l-14-14M398 87l14-14M262 144h-20M420 142h20",
]
const PENS = ["var(--foreground)", "var(--primary)"]

function DrawScene() {
  const ref = useRef<SVGSVGElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.6 })
  const [strokes, setStrokes] = useState<{ d: string; pen: string }[]>([])
  const [pen, setPen] = useState(PENS[1])
  const [doodle, setDoodle] = useState(true)
  const drawing = useRef(false)

  const point = (e: React.PointerEvent) => {
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      ref.current!.getScreenCTM()!.inverse()
    )
    return `${at.x.toFixed(1)} ${at.y.toFixed(1)}`
  }
  const line = {
    fill: "none",
    strokeWidth: 3.5,
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const

  return (
    <div className="absolute inset-0">
      <svg
        ref={ref}
        viewBox="0 0 680 350"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="A drawing pad with a sketch of a light bulb"
        className="size-full cursor-crosshair touch-pan-y"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          drawing.current = true
          const at = point(e)
          setStrokes((s) => [...s, { d: `M${at}L${at}`, pen }])
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return
          const at = point(e)
          setStrokes((s) => [
            ...s.slice(0, -1),
            { ...s[s.length - 1], d: `${s[s.length - 1].d}L${at}` },
          ])
        }}
        onPointerUp={() => (drawing.current = false)}
        onPointerCancel={() => (drawing.current = false)}
      >
        {doodle &&
          DOODLE.map((d, i) => (
            <motion.path
              key={d}
              {...line}
              stroke="var(--foreground)"
              d={d}
              initial={{ pathLength: 0, opacity: 0 }}
              animate={seen ? { pathLength: 1, opacity: 1 } : undefined}
              transition={{
                pathLength: { delay: 0.3 + i * 0.6, duration: i ? 0.6 : 1 },
                opacity: { delay: 0.3 + i * 0.6, duration: 0.01 },
              }}
            />
          ))}
        {strokes.map((s, i) => (
          <path key={i} {...line} stroke={s.pen} d={s.d} />
        ))}
      </svg>
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl border bg-background p-1.5 shadow-lg">
        {PENS.map((colour, i) => (
          <button
            key={colour}
            type="button"
            aria-label={i ? "Green pen" : "Dark pen"}
            aria-pressed={pen === colour}
            onClick={() => setPen(colour)}
            className="grid size-9 cursor-pointer place-items-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-muted"
          >
            <span
              className="size-4 rounded-full"
              style={{ background: colour }}
            />
          </button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" />
        <button
          type="button"
          aria-label="Clear the drawing"
          onClick={() => {
            setStrokes([])
            setDoodle(false)
          }}
          className="grid size-9 cursor-pointer place-items-center rounded-lg outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <IconEraser className="size-5" />
        </button>
      </div>
    </div>
  )
}
