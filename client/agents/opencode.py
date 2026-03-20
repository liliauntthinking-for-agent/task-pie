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
        command = [self.opencode_path, "run", prompt]

        if kwargs.get("model"):
            command.extend(["--model", kwargs["model"]])

        return await self._run_command(command, work_dir, timeout)