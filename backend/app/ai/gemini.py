# The ONLY file that imports Google's SDK. Swap providers by rewriting this file.
from functools import cache

from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.ai.provider import Completion, ProviderError
from app.config import settings


THINKING_ROOM = 1000


@cache
def _client() -> genai.Client:
    """Created on the first AI call, not at import: without a key, notes still work."""
    if not settings.gemini_api_key:
        raise ProviderError(401)
    return genai.Client(api_key=settings.gemini_api_key)


def _usage(response) -> tuple[int, int]:
    u = response.usage_metadata
    if u is None:
        return 0, 0
    return u.prompt_token_count or 0, (u.candidates_token_count or 0) + (u.thoughts_token_count or 0)


class GeminiProvider:
    name = "gemini"

    def __init__(self):
        self.model = settings.gemini_model

    def _config(self, system: str, max_tokens: int) -> types.GenerateContentConfig:
        return types.GenerateContentConfig(
            system_instruction=system,
            # Thinking counts towards max_output_tokens, so leave room for it: without this, a
            # 30-token title can come back empty.
            max_output_tokens=max_tokens + THINKING_ROOM,
            # LOW is the lowest level every Gemini 3 model accepts (gemini-3.8-flash rejects MINIMAL).
            thinking_config=types.ThinkingConfig(thinking_level="LOW"),
        )

    async def complete(self, system, user, *, max_tokens):
        try:
            r = await _client().aio.models.generate_content(
                model=self.model, contents=user, config=self._config(system, max_tokens))
        except APIError as e:
            raise ProviderError(e.code) from e
        return Completion(r.text or "", *_usage(r))

    async def stream(self, system, user, *, max_tokens):
        try:
            async for chunk in await _client().aio.models.generate_content_stream(
                    model=self.model, contents=user, config=self._config(system, max_tokens)):
                yield Completion(chunk.text or "", *_usage(chunk))
        except APIError as e:
            raise ProviderError(e.code) from e


class GeminiEmbedder:
    dimensions = 768  # permanent: changing it means re-embedding everything

    async def embed(self, texts, *, input_type):
        try:
            r = await _client().aio.models.embed_content(
                model="gemini-embedding-001",
                contents=texts,
                config=types.EmbedContentConfig(
                    task_type="RETRIEVAL_DOCUMENT" if input_type == "document" else "RETRIEVAL_QUERY",
                    output_dimensionality=self.dimensions,
                ),
            )
        except APIError as e:
            raise ProviderError(e.code) from e
        return [e.values for e in r.embeddings]
