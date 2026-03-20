"""Task poller - fetches tasks from server."""

import aiohttp
import asyncio
from datetime import datetime
from typing import Optional, Dict, Any

from client.config import config


class TaskPoller:
    """Polls the server for tasks to execute."""

    def __init__(self, server_url: str, client_id: str, poll_interval: int = 5):
        self.server_url = server_url.rstrip("/")
        self.client_id = client_id
        self.poll_interval = poll_interval
        self._running = False

    async def start(self, callback):
        """Start polling for tasks."""
        self._running = True
        while self._running:
            try:
                task = await self.poll()
                if task:
                    await callback(task)
            except Exception as e:
                print(f"Poll error: {e}")

            await asyncio.sleep(self.poll_interval)

    def stop(self):
        """Stop polling."""
        self._running = False

    async def poll(self) -> Optional[Dict[str, Any]]:
        """Poll server for a task."""
        async with aiohttp.ClientSession() as session:
            async with session.get(
                f"{self.server_url}/api/poll",
                params={"client_id": self.client_id}
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    if data.get("has_task"):
                        return data.get("task")
                return None

    async def send_heartbeat(self, current_task_id: Optional[str] = None):
        """Send heartbeat to server."""
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.server_url}/api/clients/{self.client_id}/heartbeat",
                json={
                    "client_id": self.client_id,
                    "current_task_id": current_task_id
                }
            ) as resp:
                return resp.status == 200

    async def report_result(
        self,
        task_id: str,
        status: str,
        output: str,
        error: Optional[str],
        started_at: datetime,
        finished_at: Optional[datetime] = None
    ):
        """Report task execution result to server."""
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{self.server_url}/api/report",
                json={
                    "task_id": task_id,
                    "client_id": self.client_id,
                    "status": status,
                    "output": output,
                    "error": error,
                    "started_at": started_at.isoformat(),
                    "finished_at": finished_at.isoformat() if finished_at else None
                }
            ) as resp:
                return resp.status == 200