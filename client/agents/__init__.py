"""Agents package."""

from client.agents.base import BaseAgent, ExecutionResult
from client.agents.claude_code import ClaudeCodeAgent
from client.agents.opencode import OpenCodeAgent
from client.config import config

__all__ = ["BaseAgent", "ExecutionResult", "ClaudeCodeAgent", "OpenCodeAgent"]

AGENTS = {
    "claude_code": lambda: ClaudeCodeAgent(claude_path=config.claude_code_path),
    "opencode": lambda: OpenCodeAgent(opencode_path=config.opencode_path),
}


def get_agent(agent_type: str, **kwargs) -> BaseAgent:
    """Get an agent instance by type."""
    if agent_type not in AGENTS:
        raise ValueError(f"Unknown agent type: {agent_type}")
    return AGENTS[agent_type]()