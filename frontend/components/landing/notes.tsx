import { IconCheck } from "@tabler/icons-react"
import { cn } from "@/lib/utils"

// The sample notes shown on the landing page. They match the demo account (backend/app/seed.py).
// `lit` turns on the highlighter over the line that answers the question.
type Body = (props: { lit: boolean }) => React.ReactNode

const Lit = ({ on, children }: { on: boolean; children: React.ReactNode }) => (
  <mark data-on={on || undefined} className="land-mark">
    {children}
  </mark>
)

const Item = ({
  done,
  children,
}: {
  done?: boolean
  children: React.ReactNode
}) => (
  <span className="flex items-center gap-2">
    <span
      className={cn(
        "grid size-3.5 shrink-0 place-items-center rounded-[4px] border border-muted-foreground/40",
        done && "border-primary bg-primary text-primary-foreground"
      )}
    >
      {done && <IconCheck className="size-2.5" stroke={4} />}
    </span>
    <span className={cn(done && "line-through opacity-60")}>{children}</span>
  </span>
)

const art = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

export const NOTES: Record<string, { title: string; Body: Body }> = {
  roadmap: {
    title: "Q1 product roadmap",
    Body: ({ lit }) => (
      <>
        <p>
          <Lit on={lit}>Ship AI search to everyone</Lit>
        </p>
        <p>Cut page load under 1s</p>
        <p>Mobile-friendly editor</p>
      </>
    ),
  },
  standup: {
    title: "Standup notes: Tuesday",
    Body: ({ lit }) => (
      <>
        <p>Yesterday: fixed the login redirect loop.</p>
        <p>
          <Lit on={lit}>Today: autosave and version history.</Lit>
        </p>
      </>
    ),
  },
  packing: {
    title: "Mountain trip: packing",
    Body: ({ lit }) => (
      <div className="flex flex-col gap-1">
        <Item done>Warm jacket</Item>
        <Item done>Power bank</Item>
        <Item>
          <Lit on={lit}>First-aid kit</Lit>
        </Item>
        <Item>
          <Lit on={lit}>Water bottle</Lit>
        </Item>
      </div>
    ),
  },
  oats: {
    title: "Overnight oats",
    Body: ({ lit }) => (
      <>
        <svg
          viewBox="0 0 160 62"
          className="mb-2 w-full text-foreground/70"
          {...art}
        >
          <path
            d="M40 24h80c0 20-14 32-40 32S40 44 40 24Z"
            className="fill-primary/10"
          />
          <path d="M34 24h92M62 58h36" />
          <circle cx="68" cy="18" r="5" className="fill-primary/30" />
          <circle cx="80" cy="15" r="6" />
          <circle cx="92" cy="18" r="5" className="fill-primary/30" />
          <path d="m112 20 18-16" />
        </svg>
        <p>
          <Lit on={lit}>Oats, milk, yoghurt, honey and fruit.</Lit> Fridge
          overnight.
        </p>
      </>
    ),
  },
  chai: {
    title: "Masala chai",
    Body: ({ lit }) => (
      <>
        <p>
          <Lit on={lit}>Boil water with ginger and cardamom.</Lit>
        </p>
        <p>Add tea, then milk and sugar.</p>
      </>
    ),
  },
  sketch: {
    title: "Login flow",
    Body: () => (
      <svg viewBox="0 0 160 66" className="w-full text-foreground/70" {...art}>
        <path d="M4 12 42 10l1 20L5 31 4 10" />
        <path d="M48 21c5-1 9-1 14 0M58 17l5 4-5 4" />
        <path d="m84 4 17 17-17 16-16-17L85 4" className="fill-primary/10" />
        <path d="M106 21c5-1 9-1 13 0M115 17l5 4-5 4" />
        <path d="m125 11 31-1 1 20-32 1 1-21" />
        <path d="M84 42v8c0 8-58 12-60-12M20 43l4-6 5 6" />
      </svg>
    ),
  },
  jwt: {
    title: "How JWT works",
    Body: () => <p>Header, payload, signature. Always pin the algorithm.</p>,
  },
  books: {
    title: "Books to read",
    Body: () => (
      <div className="flex flex-col gap-1">
        <Item done>Atomic Habits</Item>
        <Item>Deep Work</Item>
        <Item>The Pragmatic Programmer</Item>
      </div>
    ),
  },
  budget: {
    title: "Monthly budget",
    Body: () => (
      <div className="flex flex-col gap-1.5 pt-1">
        {[
          ["Rent", 40],
          ["Food", 20],
          ["Savings", 20],
        ].map(([name, part]) => (
          <span
            key={name}
            className="grid grid-cols-[3.2rem_1fr] items-center gap-2"
          >
            {name}
            <span
              className="h-1.5 rounded-full bg-primary/50"
              style={{ width: `${Number(part) * 2}%` }}
            />
          </span>
        ))}
      </div>
    ),
  },
}

export function NoteCard({
  id,
  source = 0,
  className,
}: {
  id: string
  source?: number // 1 or 2 when the answer uses this note
  className?: string
}) {
  const { title, Body } = NOTES[id]
  return (
    <div
      className={cn(
        "relative rounded-xl border bg-card p-3.5 text-left text-xs leading-relaxed text-muted-foreground shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-[border-color,box-shadow,translate] duration-500",
        source > 0 &&
          "-translate-y-1 border-primary/70 shadow-[0_14px_28px_-14px_rgb(0_80_50/0.4)] delay-1000",
        className
      )}
    >
      <p className="mb-1.5 pr-5 text-[0.8125rem] leading-snug font-medium text-foreground">
        {title}
      </p>
      <Body lit={source > 0} />
      <span
        className={cn(
          "absolute top-3 right-3 grid size-5 place-items-center rounded-full bg-primary text-[0.6875rem] font-medium text-primary-foreground transition-[scale] duration-300",
          source > 0 ? "scale-100 delay-1000" : "scale-0"
        )}
      >
        {source || ""}
      </span>
    </div>
  )
}
