from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
from app.core.config import settings
from app.api.v1.router import api_router
from app.core.exceptions import register_exception_handlers
from contextlib import asynccontextmanager
from app.core.logging import setup_logging
from app.db.session import engine

@asynccontextmanager
async def lifespan(_:FastAPI):
   setup_logging()
   yield
   await engine.dispose()

def create_app() -> FastAPI:
   app = FastAPI(
      title=settings.APP_NAME,
      debug=settings.DEBUG,
      version="1.0.0",
      lifespan=lifespan,
      openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
      docs_url=f"{settings.API_V1_PREFIX}/docs",
      redoc_url=f"{settings.API_V1_PREFIX}/redoc"
      )

   app.include_router(api_router, prefix=settings.API_V1_PREFIX)
   app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
   register_exception_handlers(app)
   return app

app = create_app()

if __name__ == "__main__":
   uvicorn.run("main:app", host="localhost", port=8000, reload=True)