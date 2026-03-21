"""Poll and report API for clients."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timezone
from app.database import get_db
from app.models import Task, Client, ExecutionHistory, TaskStatus, Project
from app.schemas import TaskPollResponse, TaskPollData, ReportRequest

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
    client = db.query(Client).filter(Client.id == client_id).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")

    running_project_ids = db.query(Task.project_id).filter(
        Task.status == TaskStatus.RUNNING.value
    ).all()
    running_project_ids = [p[0] for p in running_project_ids]

    task = db.query(Task).filter(
        Task.status == TaskStatus.PENDING.value,
        ~Task.project_id.in_(running_project_ids) if running_project_ids else True
    ).order_by(
        Task.priority.desc(),
        Task.created_at.asc()
    ).first()

    if not task:
        return TaskPollResponse(has_task=False)

    project = db.query(Project).filter(Project.id == task.project_id).first()

    task.status = TaskStatus.RUNNING.value
    task.client_id = client_id
    task.started_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(task)

    task_data = TaskPollData(
        id=task.id,
        name=task.name,
        project_id=task.project_id,
        project_name=project.name if project else task.project_id,
        prompt=task.prompt,
        agent_type=task.agent_type,
        model=task.model,
        timeout=task.timeout,
        auto_commit=task.auto_commit,
        auto_push=task.auto_push,
        repo_url=project.repo_url if project else None,
        branch=project.branch if project else None,
        work_dir=project.work_dir if project else None
    )

    return TaskPollResponse(has_task=True, task=task_data)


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
        report.finished_at = datetime.now(timezone.utc)
    task.finished_at = report.finished_at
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