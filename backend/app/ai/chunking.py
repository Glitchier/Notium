def chunk_text(text: str, size: int = 2000, overlap: int = 200) -> list[str]:
    """~500-token pieces (about 4 characters per token) that overlap by ~50 tokens."""
    text = text.strip()
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):  # don't cut mid-word: back up to the last newline or space
            cut = max(text.rfind("\n", start, end), text.rfind(" ", start, end))
            if cut > start + overlap:
                end = cut
        chunks.append(text[start:end].strip())
        if end == len(text):
            break
        start = end - overlap
    return chunks
