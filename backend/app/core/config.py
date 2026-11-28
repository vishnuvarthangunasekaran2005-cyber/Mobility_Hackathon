from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    PROJECT_NAME: str = "AutoSage AI"
    API_V1_STR: str = "/api/v1"
    DATABASE_URL: str = "sqlite:///./autosage.db"
    GROQ_API_KEY: Optional[str] = os.getenv("GROQ_API_KEY", None)
    ENVIRONMENT: str = "development"
    
    class Config:
        case_sensitive = True
        env_file = ".env"

settings = Settings()
