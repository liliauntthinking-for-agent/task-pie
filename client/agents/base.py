"""Agent CLI adapter base class."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional
import subprocess
import asyncio


@dataclass
class ExecutionResult:
    """Result of agent execution."""

    success: bool
    output: str
    error: Optional[str] = None
    exit_code: int = 0


class BaseAgent(ABC):
    """Base class for Agent CLI adapters."""

    name: str = "base"

    @abstractmethod
    async def execute(
        self,
        prompt: str,
        work_dir: str,
        timeout: int = 3600,
        **kwargs
    ) -> ExecutionResult:
        """
        Execute a task using the agent CLI.

        Args:
            prompt: The task prompt/instruction
            work_dir: Working directory for execution
            timeout: Execution timeout in seconds
            **kwargs: Additional agent-specific options

        Returns:
            ExecutionResult with success status and output
        """
        pass

    async def _run_command(
        self,
        command: list[str],
        work_dir: str,
        timeout: int
    ) -> ExecutionResult:
        """Run a shell command with timeout."""
        import os
        import shlex
        try:
            env = os.environ.copy()
            shell_cmd = ' '.join(shlex.quote(c) for c in command)
            
            process = await asyncio.create_subprocess_shell(
                shell_cmd,
                cwd=work_dir,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                env=env
            )

            try:
                stdout, stderr = await asyncio.wait_for(
                    process.communicate(),
                    timeout=timeout
                )
            except asyncio.TimeoutError:
                process.kill()
                return ExecutionResult(
                    success=False,
                    output="",
                    error=f"Execution timed out after {timeout} seconds",
                    exit_code=-1
                )

            return ExecutionResult(
                success=process.returncode == 0,
                output=stdout.decode("utf-8", errors="replace"),
                error=stderr.decode("utf-8", errors="replace") if stderr else None,
                exit_code=process.returncode or 0
            )

        except FileNotFoundError:
            return ExecutionResult(
                success=False,
                output="",
                error=f"Agent CLI not found: {command[0]}",
                exit_code=-1
            )
        except Exception as e:
            return ExecutionResult(
                success=False,
                output="",
                error=str(e),
                exit_code=-1
            )