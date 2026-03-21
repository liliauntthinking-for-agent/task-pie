"""Task-Pie Client Main Entry Point."""

import asyncio
import argparse
import aiohttp
from datetime import datetime
from typing import Optional

from client.config import config
from client.poller import TaskPoller
from client.executor import TaskExecutor


class TaskPieClient:
    """Main client class that coordinates polling and execution."""

    def __init__(self, server_url: str, client_id: str, poll_interval: int = 5):
        self.poller = TaskPoller(server_url, client_id, poll_interval)
        self.executor = TaskExecutor(config.work_base_dir)
        self.current_task_id: Optional[str] = None

    async def register(self, name: str) -> tuple[str, str]:
        """Register client with server and get credentials."""
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{config.server_url}/api/clients",
                json={"name": name}
            ) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    return data["id"], data["token"]
                else:
                    raise Exception(f"Registration failed: {await resp.text()}")

    async def handle_task(self, task: dict):
        """Handle a polled task."""
        task_id = task["id"]
        self.current_task_id = task_id
        print(f"\n{'='*50}")
        print(f"Received task: {task.get('name', task_id)}")
        print(f"Project: {task.get('project_id')}")
        print(f"{'='*50}")

        started_at = datetime.utcnow()

        try:
            # Send heartbeat with current task
            await self.poller.send_heartbeat(task_id)

            # Execute task
            result = await self.executor.execute(task)

            # Report result
            await self.poller.report_result(
                task_id=task_id,
                status="success" if result.success else "failed",
                output=result.output,
                error=result.error,
                started_at=started_at,
                finished_at=datetime.utcnow()
            )

            print(f"Task completed: {'SUCCESS' if result.success else 'FAILED'}")
            if result.error:
                print(f"Error: {result.error[:200]}...")

        except Exception as e:
            print(f"Task execution error: {e}")
            await self.poller.report_result(
                task_id=task_id,
                status="failed",
                output="",
                error=str(e),
                started_at=started_at,
                finished_at=datetime.utcnow()
            )

        finally:
            self.current_task_id = None
            await self.poller.send_heartbeat()

    async def run(self):
        """Run the client."""
        print(f"Task-Pie Client starting...")
        print(f"Server: {self.poller.server_url}")
        print(f"Client ID: {config.client_id or 'Not registered'}")
        print(f"Poll interval: {config.poll_interval}s")
        print(f"Work directory: {config.work_base_dir}")
        print("-" * 40)

        # Start heartbeat task
        asyncio.create_task(self._heartbeat_loop())

        # Start polling
        await self.poller.start(self.handle_task)

    async def _heartbeat_loop(self):
        """Periodic heartbeat."""
        while True:
            try:
                await self.poller.send_heartbeat(self.current_task_id)
            except Exception as e:
                print(f"Heartbeat error: {e}")
            await asyncio.sleep(30)  # Heartbeat every 30 seconds


async def main():
    parser = argparse.ArgumentParser(description="Task-Pie Client")
    parser.add_argument("--register", action="store_true", help="Register new client")
    parser.add_argument("--name", default=config.client_name, help="Client name")
    parser.add_argument("--server", default=config.server_url, help="Server URL")
    parser.add_argument("--id", dest="client_id", help="Client ID")
    parser.add_argument("--token", help="Client token")
    parser.add_argument("--poll-interval", type=int, default=config.poll_interval)

    args = parser.parse_args()

    client = TaskPieClient(
        server_url=args.server,
        client_id=args.client_id or config.client_id,
        poll_interval=args.poll_interval
    )

    if args.register:
        print(f"Registering client '{args.name}'...")
        client_id, token = await client.register(args.name)
        print(f"Client registered!")
        print(f"  ID: {client_id}")
        print(f"  Token: {token}")
        print("\nSet these environment variables:")
        print(f"  export TASKPIE_CLIENT_ID={client_id}")
        print(f"  export TASKPIE_CLIENT_TOKEN={token}")
        return

    if not config.client_id:
        print("Error: Client ID not set. Use --register to register a new client.")
        print("Or set TASKPIE_CLIENT_ID environment variable.")
        return

    await client.run()


if __name__ == "__main__":
    asyncio.run(main())