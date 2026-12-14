import html
import re

import nh3

ALLOWED_TAGS = {"p", "br", "strong", "em", "u", "s", "code", "pre", "blockquote",
                "ul", "ol", "li", "h1", "h2", "h3", "a", "hr", "img"}
ATTRIBUTES = {
    "a": {"href"},
    "img": {"src", "alt"},
    "ul": {"data-type"},             # checklists: <ul data-type="taskList">
    "li": {"data-type", "data-checked"},
}
# Only pictures uploaded to Notium (served at /files/<id> to their owner). No outside URLs: they
# would let a note load anything from anywhere, and no data: URLs: they would bloat every save.
OWN_IMAGE = re.compile(r"/files/[0-9a-f]{24}")
SAFE_VALUES = {"data-type": {"taskList", "taskItem"}, "data-checked": {"true", "false"}}


def _filter(tag: str, attr: str, value: str) -> str | None:
    if tag == "img" and attr == "src":
        return value if OWN_IMAGE.fullmatch(value) else None
    if attr in SAFE_VALUES:
        return value if value in SAFE_VALUES[attr] else None
    return value


def clean_html(raw: str) -> str:
    """Allowlist: anything not listed (script, onclick, javascript: links...) is removed."""
    cleaned = nh3.clean(raw, tags=ALLOWED_TAGS, attributes=ATTRIBUTES,
                        url_schemes={"http", "https", "mailto"}, attribute_filter=_filter)
    return re.sub(r"<img(?![^>]*\ssrc=)[^>]*>", "", cleaned)  # an image whose src was refused


def first_image(clean: str) -> str | None:
    """The note card's picture: the first image in the note."""
    m = re.search(r'<img[^>]*\ssrc="(/files/[0-9a-f]{24})"', clean)
    return m.group(1) if m else None


BLOCK_END = re.compile(r"</(?:p|h[1-6]|li|blockquote|pre)>|<br\s*/?>")
# Checklist items keep their box in plain text: cards, search and the AI see "☐ milk" / "☑ eggs".
TASK = re.compile(r'<li\b[^>]*\bdata-checked="(true|false)"[^>]*>')  # only checklist items have it


def html_to_text(clean: str) -> str:
    # a newline at block ends, so "<p>a</p><p>b</p>" becomes "a\nb", not "ab"
    marked = TASK.sub(lambda m: "☑ " if m.group(1) == "true" else "☐ ", clean)
    return html.unescape(nh3.clean(BLOCK_END.sub("\n", marked), tags=set())).strip()
