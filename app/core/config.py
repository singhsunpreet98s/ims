from pydantic_settings import BaseSettings,SettingsConfigDict
from sqlalchemy.engine import URL
from pydantic import computed_field
from pathlib import Path

ENV_FILE = Path(__file__).resolve().parents[2] / ".env"

class Settings(BaseSettings):
      model_config = SettingsConfigDict(env_file=ENV_FILE, env_file_encoding="utf-8", extra="ignore")

      APP_NAME: str = "IMS"
      ENVIRONMENT: str = "development"
      DEBUG: bool = True
      API_V1_PREFIX: str = "/api/v1"

      MYSQL_HOST: str = "localhost"
      MYSQL_PORT: int = 3306
      MYSQL_USER: str = "root"
      MYSQL_PASSWORD: str = "toor"
      MYSQL_DB: str = "app_db"
      DB_POOL_SIZE : int = 5
      DB_MAX_OVERFLOW : int = 10
      JWT_SECRET_KEY: str
      JWT_ALGORITHM: str = "HS256"
      ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

      @computed_field
      @property
      def database_url(self) -> str:
            return URL.create(
                  drivername="mysql+aiomysql",
                  username=self.MYSQL_USER,
                  password=self.MYSQL_PASSWORD,
                  host=self.MYSQL_HOST,
                  port=self.MYSQL_PORT,
                  database=self.MYSQL_DB,
                  query={"charset": "utf8mb4"},
            ).render_as_string(hide_password=False)

def get_settings() -> Settings:
      return Settings()

settings = get_settings()