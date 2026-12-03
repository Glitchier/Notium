import type { OrderedExcalidrawElement } from "@excalidraw/excalidraw/element/types"

const MAX_PREVIEW = 900_000 // characters; the API accepts up to 1 MB

/** Draws the board as an SVG thumbnail, in the browser (Excalidraw only runs there). "" for an empty board. */
export async function makePreview(elements: readonly unknown[]): Promise<string> {
  const { exportToSvg, restoreElements } = await import("@excalidraw/excalidraw")
  // restore fills in any missing fields, e.g. on boards created by the seed script
  const visible = restoreElements(elements as OrderedExcalidrawElement[], null).filter((e) => !e.isDeleted)
  if (!visible.length) return ""
  const svg = await exportToSvg({
    elements: visible,
    appState: { exportBackground: false, exportWithDarkMode: false },
    files: null,
    exportPadding: 16,
  })
  const text = svg.outerHTML
  return text.length > MAX_PREVIEW ? "" : text
}
