"use client"

import { useRef } from "react"
import {
  motion,
  type MotionValue,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react"
import { cn } from "@/lib/utils"
import { NoteCard } from "./notes"

const HAND = ["books", "oats", "packing", "roadmap", "chai", "sketch", "budget"]

// The closing picture: a hand of notes, dealt from one pile as you scroll to the end.
export function Fan() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.95", "end end"],
  })
  const open = useSpring(scrollYProgress, { stiffness: 90, damping: 20 })
  return (
    <div ref={ref} aria-hidden className="relative h-64 sm:h-80">
      {HAND.map((id, i) => (
        <Dealt key={id} id={id} at={i - 3} open={open} />
      ))}
    </div>
  )
}

function Dealt({
  id,
  at,
  open,
}: {
  id: string
  at: number
  open: MotionValue<number>
}) {
  // All the cards turn around one point far below, which is what makes the arc.
  const rotate = useTransform(open, [0, 1], [at * 1.2, at * 8.5])
  const y = useTransform(open, [0, 1], [190, 0])
  return (
    <motion.div
      style={{ rotate, y, originY: "1250px" }}
      className={cn(
        "absolute top-10 left-1/2 -ml-24 w-48 sm:-ml-27 sm:w-54",
        Math.abs(at) === 3 && "max-sm:hidden"
      )}
    >
      <motion.div
        whileHover={{ y: -18 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
      >
        <NoteCard
          id={id}
          className="min-h-44 shadow-[0_24px_50px_-24px_rgb(0_30_20/0.4)] sm:min-h-52 sm:p-4.5"
        />
      </motion.div>
    </motion.div>
  )
}
