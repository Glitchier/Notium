from app.ai.gemini import GeminiEmbedder, GeminiProvider
from app.ai.provider import EmbeddingProvider, TextProvider


# Routes ask for these with Depends(...); tests swap them for fakes with app.dependency_overrides.
def get_provider() -> TextProvider:
    return GeminiProvider()


def get_embedder() -> EmbeddingProvider:
    return GeminiEmbedder()
