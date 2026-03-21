"""Pydantic schemas for API."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


# Project schemas
class ProjectCreate(BaseModel):
    name: str
    repo_url: Optional[str] = None
    branch: Optional[str] = "main"
    work_dir: Optional[str] = None
    client_id: Optional[str] = None


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    repo_url: Optional[str] = None
    branch: Optional[str] = None
    work_dir: Optional[str] = None
    client_id: Optional[str] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    repo_url: Optional[str]
    branch: Optional[str]
    work_dir: Optional[str]
    client_id: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Task schemas
class TaskCreate(BaseModel):
    name: str
    project_id: str
    prompt: str
    agent_type: str = "claude_code"
    model: Optional[str] = None
    priority: int = 0
    timeout: int = 3600
    auto_commit: bool = True
    auto_push: bool = False


class TaskUpdate(BaseModel):
    name: Optional[str] = None
    project_id: Optional[str] = None
    prompt: Optional[str] = None
    agent_type: Optional[str] = None
    model: Optional[str] = None
    priority: Optional[int] = None
    status: Optional[str] = None
    timeout: Optional[int] = None
    auto_commit: Optional[bool] = None
    auto_push: Optional[bool] = None


class TaskResponse(BaseModel):
    id: str
    name: str
    project_id: str
    prompt: str
    agent_type: str
    model: Optional[str]
    priority: int
    status: str
    client_id: Optional[str]
    timeout: int
    auto_commit: bool
    auto_push: bool
    started_at: Optional[datetime]
    finished_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Client schemas
class ClientCreate(BaseModel):
    name: str
    supported_agents: Optional[str] = None


class ClientUpdate(BaseModel):
    name: Optional[str] = None
    status: Optional[str] = None
    supported_agents: Optional[str] = None


class ClientResponse(BaseModel):
    id: str
    name: str
    token: str
    status: str
    last_heartbeat: Optional[datetime]
    current_task_id: Optional[str]
    supported_agents: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# Execution history schemas
class HistoryResponse(BaseModel):
    id: str
    task_id: str
    client_id: str
    status: str
    output: Optional[str]
    error: Optional[str]
    started_at: datetime
    finished_at: Optional[datetime]
    created_at: datetime

    class Config:
        from_attributes = True


# Poll/Report schemas
class TaskPollData(BaseModel):
    """Task data with project info for client execution."""
    id: str
    name: str
    project_id: str
    project_name: str
    prompt: str
    agent_type: str
    model: Optional[str]
    timeout: int
    auto_commit: bool
    auto_push: bool
    repo_url: Optional[str]
    branch: Optional[str]
    work_dir: Optional[str]


class TaskPollResponse(BaseModel):
    has_task: bool
    task: Optional[TaskPollData] = None


class ReportRequest(BaseModel):
    task_id: str
    client_id: str
    status: str  # success, failed
    output: Optional[str] = None
    error: Optional[str] = None
    started_at: datetime
    finished_at: Optional[datetime] = None


class HeartbeatRequest(BaseModel):
    client_id: str
    current_task_id: Optional[str] = None