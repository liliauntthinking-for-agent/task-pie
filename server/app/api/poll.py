"""Poll and report API for clients."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from app.database import get_db
from app.models import Task, Client, ExecutionHistory, TaskStatus
from app.schemas import TaskPollResponse, ReportRequest

router = APIRouter(prefix="/api", tags=["poll"])


@router.get("/poll", response_model=TaskPollResponse)
def poll_task(client_id: str, db: Session = Depends(get_db)):
    """
    Poll for a task to execute.
    Returns a task that:
    1. Has status 'pending'
    2. No other running task for the same project_id
    Ordered by priority (desc) then created_at (asc)
    """
    # Verify client exists
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    # Get all running tasks' project_ids
    running_project_ids = db.query(Task.project_id).filter(
        Task.status == TaskStatus.RUNNING.value
    ).all()
    running_project_ids = [p[0] for p in running_project_ids]

    # Find a pending task whose project_id is not currently running
    task = db.query(Task).filter(
        Task.status == TaskStatus.PENDING.value,
        ~Task.project_id.in_(running_project_ids) if running_project_ids else True
    ).order_by(
        Task.priority.desc(),
        Task.created_at.asc()
    ).first()

    if not task:
        return TaskPollResponse(has_task=False)

    # Mark task as running
    task.status = TaskStatus.RUNNING.value
    task.client_id = client_id
    db.commit()
    db.refresh(task)

    return TaskPollResponse(has_task=True, task=task)


@router.post("/report")
def report_result(report: ReportRequest, db: Session = Depends(get_db)):
    """Report task execution result."""
    # Verify task exists
    task = db.query(Task).filter(Task.id == report.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")

    # Update task status
    task.status = TaskStatus.COMPLETED.value if report.status == "success" else TaskStatus.FAILED.value
    if report.finished_at is None:
        report.finished_at = datetime.utcnow()
    db.commit()

    # Create history record
    history = ExecutionHistory(
        task_id=report.task_id,
        client_id=report.client_id,
        status=report.status,
        output=report.output,
        error=report.error,
        started_at=report.started_at,
        finished_at=report.finished_at
    )
    db.add(history)
    db.commit()

    return {"status": "ok", "task_status": task.status}