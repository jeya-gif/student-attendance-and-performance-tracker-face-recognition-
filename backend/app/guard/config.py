from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    odbc_connection_string: str = (
        "DRIVER={SQL Server};SERVER=MIRAL\\SQLEXPRESS;DATABASE=StudentAttendanceDB;Trusted_Connection=yes;"
    )

    jwt_secret: str = "change-me-in-production"
    jwt_alg: str = "HS256"
    jwt_expires_min: int = 720


settings = Settings()

