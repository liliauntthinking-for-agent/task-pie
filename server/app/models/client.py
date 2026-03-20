"""Client model."""

from datetime import datetime
from sqlalchemy import String, DateTime, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base
import uuid
import secrets


class Client(Base):
    __tablename__ = "clients"

    id: Mapped[str] = mapped_column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    token: Mapped[str] = mapped_column(String(64), unique=True, default=lambda: secrets.token_hex(32))
    status: Mapped[str] = mapped_column(String(20), default="offline", index=True)
    last_heartbeat: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    current_task_id: Mapped[str] = mapped_column(String(36), nullable=True)
    supported_agents: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)