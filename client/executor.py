"""Task executor - prepares and executes tasks."""

import os
import asyncio
import subprocess
from datetime import datetime
from typing import Dict, Any

from client.config import config
from client.agents import get_agent, ExecutionResult


class TaskExecutor:
    """Executes tasks using Agent CLIs."""

    def __init__(self, work_base_dir: str = "./work"):
        self.work_base_dir = work_base_dir
        os.makedirs(work_base_dir, exist_ok=True)

    async def prepare_workspace(self, task: Dict[str, Any]) -> str:
        """Prepare workspace for task execution."""
        project_name = task.get("project_name", task.get("project_id", "default"))
        work_dir = os.path.join(self.work_base_dir, project_name)
        os.makedirs(work_dir, exist_ok=True)

        # Clone repo if specified
        repo_url = task.get("repo_url")
        if repo_url:
            # Check if repo already exists
            if not os.path.exists(os.path.join(work_dir, ".git")):
                branch = task.get("branch", "main")
                print(f"Cloning {repo_url} (branch: {branch}) to {work_dir}")
                result = subprocess.run(
                    ["git", "clone", "-b", branch, repo_url, work_dir],
                    capture_output=True,
                    text=True
                )
                if result.returncode != 0:
                    print(f"Git clone error: {result.stderr}")
                    # Try without branch specification
                    subprocess.run(
                        ["git", "clone", repo_url, work_dir],
                        capture_output=True
                    )

        return work_dir

    async def execute(self, task: Dict[str, Any]) -> ExecutionResult:
        """Execute a task."""
        work_dir = task.get("work_dir") or await self.prepare_workspace(task)
        work_dir = os.path.expanduser(work_dir)

        agent_type = task.get("agent_type", "claude_code")
        try:
            agent = get_agent(agent_type)
        except ValueError as e:
            return ExecutionResult(
                success=False,
                output="",
                error=str(e)
            )

        prompt = task.get("prompt", "")
        timeout = task.get("timeout", 3600)
        model = task.get("model")
        auto_commit = task.get("auto_commit", True)
        auto_push = task.get("auto_push", False)

        print(f"Executing task with {agent_type}" + (f" (model: {model})" if model else "") + "...")
        result = await agent.execute(
            prompt=prompt,
            work_dir=work_dir,
            timeout=timeout,
            model=model
        )

        if result.success and os.path.exists(os.path.join(work_dir, ".git")):
            git_output = []
            git_error = []
            
            if auto_commit:
                print("Auto-committing changes...")
                commit_result = subprocess.run(
                    ["git", "add", "-A"],
                    cwd=work_dir,
                    capture_output=True,
                    text=True
                )
                
                commit_result = subprocess.run(
                    ["git", "commit", "-m", f"Task: {task.get('name', 'auto-commit')}"],
                    cwd=work_dir,
                    capture_output=True,
                    text=True
                )
                git_output.append(f"Commit: {commit_result.stdout}")
                if commit_result.returncode != 0:
                    git_error.append(f"Commit error: {commit_result.stderr}")
                
                if auto_push:
                    print("Auto-pushing changes...")
                    push_result = subprocess.run(
                        ["git", "push"],
                        cwd=work_dir,
                        capture_output=True,
                        text=True
                    )
                    git_output.append(f"Push: {push_result.stdout}")
                    if push_result.returncode != 0:
                        git_error.append(f"Push error: {push_result.stderr}")
            
            if git_output:
                result.output += "\n\n[Git Operations]\n" + "\n".join(git_output)
            if git_error:
                result.error = (result.error or "") + "\n" + "\n".join(git_error)

        return result