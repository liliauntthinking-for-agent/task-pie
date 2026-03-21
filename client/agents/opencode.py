"""OpenCode agent adapter."""

import json
from client.agents.base import BaseAgent, ExecutionResult


class OpenCodeAgent(BaseAgent):
    """OpenCode CLI adapter."""

    name = "opencode"

    def __init__(self, opencode_path: str = "opencode"):
        self.opencode_path = opencode_path

    def _parse_output(self, raw_output: str) -> str:
        """Parse JSON stream output and extract meaningful content."""
        lines = raw_output.strip().split('\n')
        texts = []
        tools_used = []
        errors = []
        
        for line in lines:
            if not line.strip():
                continue
            try:
                event = json.loads(line)
                event_type = event.get("type")
                
                if event_type == "text":
                    part = event.get("part", {})
                    text = part.get("text", "")
                    if text:
                        texts.append(text)
                
                elif event_type == "error":
                    part = event.get("part", {})
                    error_msg = part.get("message", "") or event.get("error", "")
                    if error_msg:
                        errors.append(error_msg)
                
                elif event_type == "tool_use":
                    part = event.get("part", {})
                    tool_name = part.get("tool", "")
                    state = part.get("state", {})
                    status = state.get("status", "")
                    if tool_name:
                        tools_used.append(f"{tool_name}({status})")
            
            except json.JSONDecodeError:
                continue
        
        result_parts = []
        
        if texts:
            result_parts.append("=== 输出 ===")
            result_parts.append("\n".join(texts))
        
        if tools_used:
            result_parts.append("\n=== 使用的工具 ===")
            unique_tools = list(dict.fromkeys(tools_used))
            result_parts.append(", ".join(unique_tools[:20]))
            if len(unique_tools) > 20:
                result_parts.append(f"... 共 {len(unique_tools)} 个工具调用")
        
        if errors:
            result_parts.append("\n=== 错误 ===")
            result_parts.append("\n".join(errors))
        
        return "\n".join(result_parts) if result_parts else raw_output

    async def execute(
        self,
        prompt: str,
        work_dir: str,
        timeout: int = 3600,
        **kwargs
    ) -> ExecutionResult:
        """Execute task using OpenCode CLI."""
        command = [
            self.opencode_path,
            "run",
            prompt,
            "--format", "json"
        ]

        if kwargs.get("model"):
            command.extend(["--model", kwargs["model"]])

        result = await self._run_command(command, work_dir, timeout)
        
        if result.output:
            result.output = self._parse_output(result.output)
        
        return result