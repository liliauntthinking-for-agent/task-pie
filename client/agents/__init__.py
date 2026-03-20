"""Agents package."""

from client.agents.base import BaseAgent, ExecutionResult
from client.agents.claude_code import ClaudeCodeAgent
from client.agents.opencode import OpenCodeAgent

__all__ = ["BaseAgent", "ExecutionResult", "ClaudeCodeAgent", "OpenCodeAgent"]

# Agent registry
AGENTS = {
    "claude_code": ClaudeCodeAgent,
    "opencode": OpenCodeAgent,
}


def get_agent(agent_type: str, **kwargs) -> BaseAgent:
    """Get an agent instance by type."""
    if agent_type not in AGENTS:
        raise ValueError(f"Unknown agent type: {agent_type}")
    return AGENTS[agent_type](**kwargs)