from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://pharmcat:pharmcat@db:5432/pharmcat"
    pharmcat_jar: str = "/app/pharmcat.jar"
    jobs_dir: str = "/data/pharmcat_jobs"
    max_file_size_mb: int = 50

    model_config = {"env_file": ".env"}


settings = Settings()
