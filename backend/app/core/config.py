"""Environment-driven application settings (pydantic-settings)."""

from __future__ import annotations

from functools import lru_cache
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All runtime configuration is read from environment / .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "SajhaLoad"
    app_env: str = "development"
    debug: bool = True

    database_url: str = "sqlite:///./data/sajhaload.db"

    cors_origins: List[str] = Field(
        default=[
            "http://localhost:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    )

    # Groq / LLM
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    llm_provider: str = "auto"  # auto | groq | mock
    llm_timeout_seconds: float = 20.0
    llm_max_retries: int = 2

    # Optional OSRM
    osrm_base_url: str = ""

    # Optimisation
    solver_time_limit_seconds: float = 10.0
    solver_seed: int = 42

    # Safety: destructive demo reset must be explicitly enabled
    allow_destructive_seed: bool = False

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_cors(cls, value: object) -> object:
        if isinstance(value, str):
            return [part.strip() for part in value.split(",") if part.strip()]
        return value

    @property
    def is_demo_environment(self) -> bool:
        return self.app_env.lower() in {"development", "demo", "test"}

    @property
    def groq_configured(self) -> bool:
        return bool(self.groq_api_key.strip())


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
