from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    mongodb_uri: str
    test_mongodb_uri: str = ""
    # The site's public origin. Better Auth runs there, so it's the JWT issuer AND audience.
    auth_url: str = "http://localhost:3000"

    # AI (guide 05). The model name is config, not code: free models get renamed.
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.5-flash-lite"
    ai_user_daily_limit: int = 30
    ai_global_daily_limit: int = 150  # keep it BELOW the free tier's daily cap

    # Atlas cosine scores run 0..1. Below this, a "nearest" note isn't really related (guide 06).
    vector_min_score: float = 0.7


settings = Settings()
