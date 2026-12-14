"use client"

import {
  type Editor,
  EditorContent,
  useEditor,
  useEditorState,
} from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { TaskItem, TaskList } from "@tiptap/extension-list"
import Image from "@tiptap/extension-image"
import { Placeholder } from "@tiptap/extensions"
import {
  IconBlockquote,
  IconBold,
  IconCode,
  IconH1,
  IconH2,
  IconH3,
  IconItalic,
  IconList,
  IconListNumbers,
  IconStrikethrough,
  IconUnderline,
} from "@tabler/icons-react"
import { useEffect } from "react"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { Toggle } from "@/components/ui/toggle"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"

// One rounded, bordered box: the toolbar is its top row, the writing area below.
// overflow-clip (not hidden) so the toolbar can stay stuck to the top while you scroll.
const BOX = "flex flex-col overflow-clip rounded-xl border bg-card shadow-xs"

type Props = {
  initialHtml: string
  onChange: (html: string) => void
  onReady?: (editor: Editor) => void
}

// The editor parses HTML through its own schema; we never inject HTML with dangerouslySetInnerHTML.
export function NoteEditor({ initialHtml, onChange, onReady }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] }, // the server's sanitizer allows h1–h3 only
        link: { openOnClick: false, protocols: ["http", "https", "mailto"] },
      }),
      // Kept so older notes with inline checklists/pictures still display. New notes use a
      // checklist note kind and note pictures instead (like Google Keep).
      TaskList,
      TaskItem.configure({ nested: true }),
      Image,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: initialHtml,
    autofocus: initialHtml ? false : "end", // a brand-new note: start typing straight away
    immediatelyRender: false, // required with server rendering in Next.js
    editorProps: {
      attributes: {
        class:
          "prose prose-neutral dark:prose-invert max-w-none min-h-[45vh] px-5 py-4 focus:outline-none",
        "aria-label": "Note content",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  })

  useEffect(() => {
    if (editor && onReady) onReady(editor)
  }, [editor, onReady])

  if (!editor) return <div className={cn(BOX, "min-h-[calc(45vh+2.75rem)]")} />

  return (
    <div className={BOX}>
      <Toolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}

function Toolbar({ editor }: { editor: Editor }) {
  // Re-render the toolbar when the selection's formatting changes.
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
    }),
  })
  const chain = () => editor.chain().focus()

  const buttons = [
    {
      key: "bold",
      label: "Bold",
      icon: IconBold,
      run: () => chain().toggleBold().run(),
    },
    {
      key: "italic",
      label: "Italic",
      icon: IconItalic,
      run: () => chain().toggleItalic().run(),
    },
    {
      key: "underline",
      label: "Underline",
      icon: IconUnderline,
      run: () => chain().toggleUnderline().run(),
    },
    {
      key: "strike",
      label: "Strikethrough",
      icon: IconStrikethrough,
      run: () => chain().toggleStrike().run(),
    },
    {
      key: "code",
      label: "Inline code",
      icon: IconCode,
      run: () => chain().toggleCode().run(),
    },
    "sep",
    {
      key: "h1",
      label: "Heading 1",
      icon: IconH1,
      run: () => chain().toggleHeading({ level: 1 }).run(),
    },
    {
      key: "h2",
      label: "Heading 2",
      icon: IconH2,
      run: () => chain().toggleHeading({ level: 2 }).run(),
    },
    {
      key: "h3",
      label: "Heading 3",
      icon: IconH3,
      run: () => chain().toggleHeading({ level: 3 }).run(),
    },
    "sep",
    {
      key: "bullet",
      label: "Bullet list",
      icon: IconList,
      run: () => chain().toggleBulletList().run(),
    },
    {
      key: "ordered",
      label: "Numbered list",
      icon: IconListNumbers,
      run: () => chain().toggleOrderedList().run(),
    },
    {
      key: "quote",
      label: "Quote",
      icon: IconBlockquote,
      run: () => chain().toggleBlockquote().run(),
    },
  ] as const

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="sticky top-0 z-10 flex min-h-11 flex-wrap items-center gap-0.5 border-b bg-muted/40 px-2 py-1 backdrop-blur"
    >
      {buttons.map((b, i) =>
        b === "sep" ? (
          <Separator
            key={i}
            orientation="vertical"
            className="mx-1 data-vertical:h-5 data-vertical:self-auto"
          />
        ) : (
          <Tooltip key={b.key}>
            <TooltipTrigger asChild>
              <Toggle
                size="sm"
                aria-label={b.label}
                pressed={state[b.key]}
                onPressedChange={b.run}
              >
                <b.icon />
              </Toggle>
            </TooltipTrigger>
            <TooltipContent>{b.label}</TooltipContent>
          </Tooltip>
        )
      )}
    </div>
  )
}
