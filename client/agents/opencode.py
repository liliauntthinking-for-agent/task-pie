"""OpenCode agent adapter."""

from client.agents.base import BaseAgent, ExecutionResult


class OpenCodeAgent(BaseAgent):
    """OpenCode CLI adapter."""

    name = "opencode"

    def __init__(self, opencode_path: str = "opencode"):
        self.opencode_path = opencode_path

    async def execute(
        self,
        prompt: str,
        work_dir: str,
        timeout: int = 3600,
        **kwargs
    ) -> ExecutionResult:
        """Execute task using OpenCode CLI."""
        # Build command - adjust based on actual OpenCode CLI syntax
        command = [self.opencode_path]

        # Add prompt (adjust syntax as needed for OpenCode)
        command.extend(["--prompt", prompt])

        # Add optional flags
        if kwargs.get("model"):
            command.extend(["--model", kwargs["model"]])

        return await self._run_command(command, work_dir, timeout)