"use client"

import { useRef, useState } from "react"
import {
  motion,
  type MotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import { IconSparkles } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

const STEPS = [
  {
    title: "You write, however you like",
    text: "Notes, lists and drawings go in as they are. Nothing needs a tag or a special format.",
  },
  {
    title: "Notium maps what they mean",
    text: "Similar ideas end up close together. That's how “something for breakfast” finds Overnight oats, though the note never says breakfast.",
  },
  {
    title: "You ask, and it shows its sources",
    text: "The closest notes become a short answer, with a link to each one so you can check it.",
  },
]

const SIZE = 340 // px, each sheet
const GAP = 180 // px between sheets once they're apart

// Three sheets stacked in 3D. Scrolling pulls them apart and steps through the explanation.
export function Layers() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.75", "end end"],
  })
  const p = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 26,
    mass: 0.4,
  })
  const apart = useTransform(p, [0.12, 0.48], [0.1, 1])
  const turn = useTransform(p, [0, 1], [-52, -36])
  const [step, setStep] = useState(0)
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setStep(v > 0.78 ? 2 : v > 0.54 ? 1 : 0)
  )

  return (
    <div ref={ref} className="lg:h-[270svh]">
      <div className="grid items-center gap-x-16 gap-y-4 lg:sticky lg:top-16 lg:h-[calc(100svh-4rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <h2
            id="how-title"
            className="text-4xl leading-[1.08] font-medium tracking-[-0.03em] text-balance sm:text-5xl"
          >
            Ask in your words. Get your own notes back.
          </h2>
          <ol className="mt-10 flex flex-col">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                className={cn(
                  "relative border-l-2 py-4 pl-6 transition-colors duration-500",
                  i === step ? "border-primary" : "border-border"
                )}
              >
                <h3
                  className={cn(
                    "text-lg font-medium transition-colors duration-500",
                    i !== step && "lg:text-muted-foreground"
                  )}
                >
                  {s.title}
                </h3>
                <p className="mt-1 max-w-[46ch] leading-relaxed text-pretty text-muted-foreground">
                  {s.text}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div
          aria-hidden
          className="relative grid h-[30rem] place-items-center overflow-hidden max-sm:-mx-5 sm:h-[38rem] lg:h-full lg:overflow-visible"
        >
          <div className="scale-[0.74] [transform-style:preserve-3d] sm:scale-100 xl:scale-110">
            <motion.div
              style={{ width: SIZE, height: SIZE, rotateX: 58, rotateZ: turn }}
              className="relative [transform-style:preserve-3d]"
            >
              <Sheet i={0} step={step} apart={apart}>
                <NotesSheet />
              </Sheet>
              <Thread x={86} y={92} apart={apart} on={step === 2} />
              <Thread x={112} y={190} apart={apart} on={step === 2} />
              <Sheet i={1} step={step} apart={apart}>
                <MeaningSheet on={step >= 1} />
              </Sheet>
              <Sheet i={2} step={step} apart={apart}>
                <AnswerSheet />
              </Sheet>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Sheet({
  i,
  step,
  apart,
  children,
}: {
  i: number
  step: number
  apart: MotionValue<number>
  children: React.ReactNode
}) {
  const z = useTransform(apart, (v) => (i - 1) * GAP * v)
  return (
    <motion.div style={{ z }} className="absolute inset-0">
      <div
        className={cn(
          "size-full rounded-3xl border-[1.5px] bg-card p-5 shadow-[-14px_18px_40px_-18px_rgb(0_30_20/0.3)] transition-[border-color] duration-500",
          i === step ? "border-primary" : "border-foreground/20"
        )}
      >
        {children}
      </div>
    </motion.div>
  )
}

// A vertical thread from a note, through its dot on the map, up to the answer: a flat strip
// stood on its end. The x and y match the dots in MeaningSheet.
function Thread({
  x,
  y,
  apart,
  on,
}: {
  x: number
  y: number
  apart: MotionValue<number>
  on: boolean
}) {
  const z = useTransform(apart, (v) => -GAP * v)
  const height = useTransform(apart, (v) => 2 * GAP * v)
  return (
    <motion.span
      style={{ x, y, z, rotateX: 90, height, originY: 0 }}
      className={cn(
        "absolute top-0 left-0 w-0 border-l-2 border-dashed transition-[border-color,opacity] duration-500",
        on ? "border-primary opacity-100" : "border-foreground/40 opacity-50"
      )}
    />
  )
}

function NotesSheet() {
  return (
    <div className="grid h-full grid-cols-2 grid-rows-3 gap-3">
      {[
        "Overnight oats",
        "Roadmap",
        "Masala chai",
        "Packing list",
        "JWT",
        "Books",
      ].map((title, i) => (
        <div
          key={title}
          className={cn(
            "rounded-lg border border-foreground/20 bg-background p-2.5",
            (i === 0 || i === 2) && "border-primary/60 bg-primary/10"
          )}
        >
          <p className="truncate text-[0.8125rem] font-medium">{title}</p>
          <span className="mt-2 block h-1.5 w-11/12 rounded-full bg-foreground/12" />
          <span className="mt-1.5 block h-1.5 w-2/3 rounded-full bg-foreground/12" />
        </div>
      ))}
    </div>
  )
}

const DOTS = [
  [86, 92, 1],
  [130, 130, 1],
  [64, 150, 1],
  [112, 190, 1],
  [226, 62, 0],
  [262, 96, 0],
  [212, 112, 0],
  [250, 226, 0],
  [212, 262, 0],
  [274, 268, 0],
  [60, 262, 0],
  [104, 276, 0],
]
const JOINS = [
  [0, 1],
  [0, 2],
  [2, 3],
  [1, 3],
  [4, 5],
  [5, 6],
  [4, 6],
  [7, 8],
  [8, 9],
  [7, 9],
  [10, 11],
]

function MeaningSheet({ on }: { on: boolean }) {
  return (
    <svg viewBox="20 20 300 300" className="size-full overflow-visible">
      {JOINS.map(([a, b]) => (
        <line
          key={`${a}-${b}`}
          x1={DOTS[a][0]}
          y1={DOTS[a][1]}
          x2={DOTS[b][0]}
          y2={DOTS[b][1]}
          className={a < 4 ? "stroke-primary" : "stroke-foreground/25"}
          strokeWidth="1.5"
        />
      ))}
      <motion.circle
        cx="98"
        cy="141"
        fill="none"
        className="stroke-primary"
        strokeWidth="1.5"
        strokeDasharray="5 5"
        initial={false}
        animate={{ r: on ? 76 : 30, opacity: on ? 1 : 0 }}
        transition={{ type: "spring", stiffness: 90, damping: 16 }}
      />
      {DOTS.map(([x, y, hit]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={hit ? 8 : 6}
          className={hit ? "fill-primary" : "fill-foreground/30"}
        />
      ))}
      <text
        x="98"
        y="240"
        textAnchor="middle"
        className="fill-foreground text-[15px] font-medium"
      >
        food
      </text>
      <text
        x="236"
        y="146"
        textAnchor="middle"
        className="fill-muted-foreground text-[14px]"
      >
        work
      </text>
      <text
        x="246"
        y="306"
        textAnchor="middle"
        className="fill-muted-foreground text-[14px]"
      >
        trips
      </text>
    </svg>
  )
}

function AnswerSheet() {
  return (
    <div className="flex h-full flex-col gap-4">
      <p className="ml-8 rounded-2xl rounded-tr-sm bg-muted px-4 py-3 text-[0.9375rem] font-medium">
        Something for breakfast?
      </p>
      <div className="mr-3 rounded-2xl rounded-tl-sm border border-primary/50 bg-primary/10 px-4 py-3.5">
        <IconSparkles className="mb-2 size-5 text-primary" />
        <p className="text-xl leading-snug font-medium text-balance">
          Overnight oats, with masala chai.
        </p>
      </div>
      <div className="mt-auto flex gap-2 text-xs font-medium">
        {["Overnight oats", "Masala chai"].map((s, i) => (
          <span
            key={s}
            className="flex items-center gap-1.5 rounded-full border border-foreground/20 bg-background py-1 pr-3 pl-1"
          >
            <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
              {i + 1}
            </span>
            {s}
          </span>
        ))}
      </div>
    </div>
  )
}
