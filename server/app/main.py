"""FastAPI main entry point."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import init_db
from app.api import tasks, clients, history, poll, projects

# Initialize database
init_db()

# Create FastAPI app
app = FastAPI(
    title="Task-Pie",
    description="Agent CLI Task Scheduler",
    version="0.1.0"
)

# CORS middleware for web frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify allowed origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(projects.router)
app.include_router(tasks.router)
app.include_router(clients.router)
app.include_router(history.router)
app.include_router(poll.router)


@app.get("/")
def root():
    return {"message": "Task-Pie API", "version": "0.1.0"}


@app.get("/health")
def health():
    return {"status": "healthy"}