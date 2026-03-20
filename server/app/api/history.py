"""Execution history API."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models import ExecutionHistory, Task
from app.schemas import HistoryResponse

router = APIRouter(prefix="/api/history", tags=["history"])


@router.get("/", response_model=List[HistoryResponse])
def list_history(
    task_id: Optional[str] = None,
    client_id: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """List execution history with optional filters."""
    query = db.query(ExecutionHistory)
    if task_id:
        query = query.filter(ExecutionHistory.task_id == task_id)
    if client_id:
        query = query.filter(ExecutionHistory.client_id == client_id)
    return query.order_by(ExecutionHistory.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/{history_id}", response_model=HistoryResponse)
def get_history(history_id: str, db: Session = Depends(get_db)):
    """Get a specific history entry."""
    history = db.query(ExecutionHistory).filter(ExecutionHistory.id == history_id).first()
    if not history:
        raise HTTPException(status_code=404, detail="History not found")
    return history


@router.get("/task/{task_id}")
def get_task_history(task_id: str, db: Session = Depends(get_db)):
    """Get all history for a specific task."""
    task = db.query(Task).filter(Task.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    history = db.query(ExecutionHistory).filter(
        ExecutionHistory.task_id == task_id
    ).order_by(ExecutionHistory.created_at.desc()).all()

    return history