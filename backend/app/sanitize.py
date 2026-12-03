import html
import re

import nh3

ALLOWED_TAGS = {"p", "br", "strong", "em", "u", "s", "code", "pre", "blockquote",
                "ul", "ol", "li", "h1", "h2", "h3", "a", "hr"}


def clean_html(raw: str) -> str:
    """Allowlist: anything not listed (script, onclick, javascript: links...) is removed."""
    return nh3.clean(raw, tags=ALLOWED_TAGS, attributes={"a": {"href"}},
                     url_schemes={"http", "https", "mailto"})


BLOCK_END = re.compile(r"</(?:p|h[1-6]|li|blockquote|pre)>|<br\s*/?>")


def html_to_text(clean: str) -> str:
    # a newline at block ends, so "<p>a</p><p>b</p>" becomes "a\nb", not "ab"
    return html.unescape(nh3.clean(BLOCK_END.sub("\n", clean), tags=set())).strip()
