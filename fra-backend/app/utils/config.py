"""
Configuration settings for FRA Atlas Backend
"""

from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    # Database
    DATABASE_URL: str = "postgresql://fra_user:fra_password@localhost:5432/fra_atlas"
    POSTGRES_DB: str = "fra_atlas"
    POSTGRES_USER: str = "fra_user"
    POSTGRES_PASSWORD: str = "fra_password"
    POSTGRES_HOST: str = "localhost"
    POSTGRES_PORT: int = 5432
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # CORS
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "https://your-frontend-domain.com"
    ]
    ALLOWED_HOSTS: List[str] = ["*"]
    
    # GeoServer
    GEOSERVER_URL: str = "http://localhost:8080/geoserver"
    GEOSERVER_USER: str = "admin"
    GEOSERVER_PASSWORD: str = "geoserver"
    
    # AI Services
    TESSERACT_PATH: str = "/usr/bin/tesseract"
    SPACY_MODEL: str = "en_core_web_sm"
    
    # File Upload
    UPLOAD_DIR: str = "uploads"
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_EXTENSIONS: List[str] = [".pdf", ".jpg", ".jpeg", ".png", ".tiff"]
    
    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "fra_atlas.log"
    
    class Config:
        env_file = ".env"
        case_sensitive = True

settings = Settings()
