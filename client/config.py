"""Client configuration."""

import os
from dataclasses import dataclass


@dataclass
class Config:
    """Client configuration."""

    # Server settings
    server_url: str = os.getenv("TASKPIE_SERVER_URL", "http://localhost:8000")

    # Client settings
    client_id: str = os.getenv("TASKPIE_CLIENT_ID", "")
    client_token: str = os.getenv("TASKPIE_CLIENT_TOKEN", "")
    client_name: str = os.getenv("TASKPIE_CLIENT_NAME", "default-client")

    # Polling settings
    poll_interval: int = int(os.getenv("TASKPIE_POLL_INTERVAL", "5"))  # seconds

    # Execution settings
    work_base_dir: str = os.getenv("TASKPIE_WORK_DIR", os.path.expanduser("~/.task-pie/workspace"))

    # Agent settings
    claude_code_path: str = os.getenv("TASKPIE_CLAUDE_PATH", "claude")
    opencode_path: str = os.getenv("TASKPIE_OPENCODE_PATH", "opencode")


config = Config()