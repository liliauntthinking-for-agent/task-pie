"""Claude Code agent adapter."""

import os
from client.agents.base import BaseAgent, ExecutionResult


class ClaudeCodeAgent(BaseAgent):
    """Claude Code CLI adapter."""

    name = "claude_code"

    def __init__(self, claude_path: str = "claude"):
        self.claude_path = claude_path

    async def execute(
        self,
        prompt: str,
        work_dir: str,
        timeout: int = 3600,
        **kwargs
    ) -> ExecutionResult:
        """Execute task using Claude Code CLI."""
        # Build command
        command = [self.claude_path]

        # Add prompt
        command.extend(["--prompt", prompt])

        # Add optional flags
        if kwargs.get("dangerously_skip_permissions"):
            command.append("--dangerously-skip-permissions")

        if kwargs.get("model"):
            command.extend(["--model", kwargs["model"]])

        return await self._run_command(command, work_dir, timeout)