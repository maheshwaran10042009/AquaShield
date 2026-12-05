import os
from functools import lru_cache

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./aquashield.db"
    jwt_secret: str = "local-development-secret-change-before-deployment"
    jwt_expire_minutes: int = 60
    cors_origins: str = "http://localhost:5173"
    demo_mode: bool = True

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @model_validator(mode="after")
    def validate_vercel_configuration(self):
        if os.getenv("VERCEL") == "1":
            if not os.getenv("DATABASE_URL") or self.database_url.startswith("sqlite"):
                raise ValueError("Set DATABASE_URL to a persistent PostgreSQL database on Vercel.")
            if len(self.jwt_secret) < 32 or self.jwt_secret == "local-development-secret-change-before-deployment":
                raise ValueError("Set JWT_SECRET to a unique random value of at least 32 characters on Vercel.")
        return self

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
