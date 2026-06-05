from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "postgresql+psycopg://timeletter:timeletter@localhost:5432/timeletter"
    jwt_secret: str = "change-this-in-local-only"
    access_token_expire_minutes: int = 60

    model_config = SettingsConfigDict(env_file=("../.env", ".env"), env_file_encoding="utf-8")


settings = Settings()
