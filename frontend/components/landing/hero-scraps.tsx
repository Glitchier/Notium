"use client"

import { useEffect } from "react"
import {
  motion,
  type MotionValue,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import { IconSparkles } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { NoteCard } from "./notes"

const paper = "shadow-[0_22px_44px_-20px_rgb(0_40_25/0.4)]"

const Photo = () => (
  <div className={cn("rounded-lg border bg-card p-2 pb-3", paper)}>
    <svg viewBox="0 0 160 112" className="block w-full rounded-[5px]">
      <path d="M0 0h160v112H0z" fill="#f6dcc4" />
      <circle cx="112" cy="36" r="14" fill="#ee8a54" />
      <path d="m0 84 42-38 26 22 24-28 68 50v22H0Z" fill="#8fa3b5" />
      <path d="m0 102 36-28 34 22 38-24 52 30v10H0Z" fill="#3f5266" />
    </svg>
    <p className="mt-2.5 text-center text-xs text-muted-foreground">
      First light, day two
    </p>
  </div>
)

const Sticky = () => (
  <div
    className={cn(
      "rounded-sm rounded-br-3xl bg-[#fbe594] p-4 pb-7 text-left text-base leading-snug font-medium text-[#41340a]",
      paper
    )}
  >
    Call Mum about Sunday lunch
  </div>
)

const Question = () => (
  <div
    className={cn(
      "flex items-start gap-2 rounded-2xl rounded-bl-sm bg-[#1d2321] p-3.5 text-left text-sm leading-snug font-medium text-white",
      paper
    )}
  >
    <IconSparkles className="mt-px size-4 shrink-0 text-chart-1" />
    What do I still need to pack?
  </div>
)

// Where each scrap lies, how far it leans, and how strongly it follows the pointer.
// `dx` and `dy` carry it behind the app window as you scroll.
const SCRAPS = [
  {
    at: "top-[6%] left-[3%] w-44 xl:w-52",
    lean: -7,
    depth: 16,
    dx: 260,
    dy: 520,
    body: <Photo />,
  },
  {
    at: "top-[60%] left-[3%] w-44 xl:top-[57%] xl:left-[8%] xl:w-56",
    lean: 5,
    depth: 30,
    dx: 160,
    dy: 330,
    body: <NoteCard id="packing" className={paper} />,
  },
  {
    at: "top-[41%] left-[1%] w-36 max-xl:hidden",
    lean: -3,
    depth: 10,
    dx: 300,
    dy: 380,
    body: <Sticky />,
  },
  {
    at: "top-[5%] right-[4%] w-48 xl:w-60",
    lean: 6,
    depth: 22,
    dx: -260,
    dy: 520,
    body: <NoteCard id="sketch" className={paper} />,
  },
  {
    at: "top-[42%] right-[1.5%] w-48 max-xl:hidden",
    lean: -4,
    depth: 34,
    dx: -280,
    dy: 400,
    body: <Question />,
  },
  {
    at: "top-[64%] right-[4%] w-44 xl:right-[11%] xl:w-52",
    lean: 3,
    depth: 14,
    dx: -150,
    dy: 300,
    body: <NoteCard id="chai" className={paper} />,
  },
]

// Loose thoughts around the headline. Scroll, and they slip into the app window.
export function HeroScraps() {
  const { scrollY } = useScroll()
  const gather = useSpring(useTransform(scrollY, [40, 520], [0, 1]), {
    stiffness: 140,
    damping: 26,
  })
  const x = useSpring(useMotionValue(0), { stiffness: 60, damping: 18 })
  const y = useSpring(useMotionValue(0), { stiffness: 60, damping: 18 })

  useEffect(() => {
    if (
      !matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)")
        .matches
    )
      return
    const follow = (e: PointerEvent) => {
      x.set(e.clientX / innerWidth - 0.5)
      y.set(e.clientY / innerHeight - 0.5)
    }
    addEventListener("pointermove", follow, { passive: true })
    return () => removeEventListener("pointermove", follow)
  }, [x, y])

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 mx-auto hidden h-[40rem] max-w-[100rem] select-none lg:block"
    >
      {SCRAPS.map((scrap, i) => (
        <Scrap key={i} i={i} {...scrap} gather={gather} px={x} py={y} />
      ))}
    </div>
  )
}

function Scrap({
  i,
  at,
  lean,
  depth,
  dx,
  dy,
  body,
  gather,
  px,
  py,
}: (typeof SCRAPS)[number] & {
  i: number
  gather: MotionValue<number>
  px: MotionValue<number>
  py: MotionValue<number>
}) {
  const x = useTransform(() => gather.get() * dx - px.get() * depth)
  const y = useTransform(() => gather.get() * dy - py.get() * depth)
  const rotate = useTransform(gather, [0, 1], [lean, 0])
  const scale = useTransform(gather, [0, 1], [1, 0.7])
  const opacity = useTransform(gather, [0.65, 1], [1, 0])
  return (
    <motion.div
      style={{ x, y, rotate, scale, opacity }}
      className={cn("absolute", at)}
    >
      <div
        className="land-drop"
        style={{ animationDelay: `${350 + i * 110}ms` }}
      >
        <div className="land-bob" style={{ animationDelay: `${i * -1.7}s` }}>
          {body}
        </div>
      </div>
    </motion.div>
  )
}
