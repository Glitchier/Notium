"use client"

import { useState } from "react"
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox"
import { useTags } from "@/features/notes"

const MAX_TAGS = 20

// Same rules as the backend: lowercase, no leading "#", 1–40 chars.
const clean = (text: string) =>
  text.trim().toLowerCase().replace(/^#/, "").slice(0, 40)

// shadcn's Combobox "chips" pattern: pick one of your existing tags, or type a new one.
export function TagInput({
  tags,
  onChange,
}: {
  tags: string[]
  onChange: (tags: string[]) => void
}) {
  const anchor = useComboboxAnchor()
  const { data: allTags = [] } = useTags()
  const [query, setQuery] = useState("")
  const typed = clean(query)
  // The typed word becomes a "Create" option when it isn't a tag yet.
  const items =
    typed && !allTags.includes(typed) ? [...allTags, typed] : allTags
  const full = tags.length >= MAX_TAGS

  return (
    <Combobox
      multiple
      autoHighlight
      items={items}
      value={tags}
      onValueChange={(next: string[]) => {
        onChange(
          [...new Set(next.map(clean).filter(Boolean))]
            .slice(0, MAX_TAGS)
            .sort()
        )
        setQuery("")
      }}
      inputValue={query}
      onInputValueChange={setQuery}
    >
      <ComboboxChips
        ref={anchor}
        className="min-h-8 min-w-56 flex-1 py-1 sm:max-w-md"
      >
        <ComboboxValue>
          {(values: string[]) => (
            <>
              {values.map((tag) => (
                <ComboboxChip key={tag} aria-label={tag}>
                  #{tag}
                </ComboboxChip>
              ))}
              <ComboboxChipsInput
                placeholder={full ? "" : tags.length ? "Add tag…" : "Add tags…"}
                disabled={full}
                aria-label="Add tag"
              />
            </>
          )}
        </ComboboxValue>
      </ComboboxChips>
      <ComboboxContent anchor={anchor}>
        <ComboboxEmpty>Type to create a tag.</ComboboxEmpty>
        <ComboboxList>
          {(tag: string) => (
            <ComboboxItem key={tag} value={tag}>
              {allTags.includes(tag) ? `#${tag}` : `Create “#${tag}”`}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
