"""
配置管理 - 环境变量与常量定义
"""

from pathlib import Path
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """应用配置 - 支持环境变量覆盖"""
    
    # 基础路径
    BASE_DIR: Path = Path(__file__).parent.parent.parent
    PROJECTS_DIR: Path = BASE_DIR / "projects"
    UPLOADS_DIR: Path = BASE_DIR / "uploads"
    
    # API配置
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    
    # AI API配置（用户可配置）
    DEFAULT_AI_API_URL: str = "https://api.openai.com/v1/chat/completions"
    DEFAULT_AI_MODEL: str = "gpt-3.5-turbo"
    
    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
