from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.config import APP_TITLE, APP_VERSION, CORS_ORIGINS
from backend.routers import meetings, search, analytics

app = FastAPI(title=APP_TITLE, version=APP_VERSION)

# Allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(meetings.router)
app.include_router(search.router)
app.include_router(analytics.router)


@app.get("/")
def root():
    return {"message": f"{APP_TITLE} v{APP_VERSION} is running"}


@app.get("/health")
def health():
    return {"status": "ok"}
