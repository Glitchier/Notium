// Shown before the first word arrives: three soft dots + a shimmering status line.
export function AIThinking({ label }: { label: string }) {
  return (
    <span role="status" className="inline-flex items-center gap-2.5 py-0.5 text-sm">
      <span className="flex items-center gap-1" aria-hidden>
        {[0, 160, 320].map((delay) => (
          <span
            key={delay}
            className="ai-dot size-1.5 rounded-full bg-primary"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </span>
      <span className="ai-shimmer font-medium">{label}</span>
    </span>
  )
}

// Shown at the end of the text while it is still streaming in.
export function AICaret() {
  return (
    <span
      aria-hidden
      className="ai-caret ml-0.5 inline-block h-[1.1em] w-[2px] translate-y-[0.2em] rounded-full bg-primary"
    />
  )
}
