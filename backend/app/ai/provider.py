from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Literal, Protocol


@dataclass
class Completion:
    text: str
    input_tokens: int = 0
    output_tokens: int = 0


class ProviderError(Exception):
    """Any failure from the AI vendor. Routes catch this, never a vendor's own exception type."""

    def __init__(self, status: int):
        super().__init__(f"AI provider error {status}")
        self.status = status


class TextProvider(Protocol):
    name: str
    model: str

    async def complete(self, system: str, user: str, *, max_tokens: int) -> Completion: ...

    # Yields text pieces; the token counts on each piece are running totals.
    def stream(self, system: str, user: str, *, max_tokens: int) -> AsyncIterator[Completion]: ...


class EmbeddingProvider(Protocol):
    dimensions: int

    async def embed(self, texts: list[str], *, input_type: Literal["document", "query"]) -> list[list[float]]: ...
