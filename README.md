# Task-Pie

Agent CLI 任务调度系统，支持 Claude Code 和 OpenCode 等多种 Agent CLI。

## 系统架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│   Web Frontend  │────▶│    Server API   │◀────│     Client      │
│   (React SPA)   │     │   (FastAPI)     │     │    (Python)     │
└─────────────────┘     └────────┬────────┘     └────────┬────────┘
                                 │                       │
                          ┌──────▼──────┐        ┌───────▼───────┐
                          │   SQLite    │        │  Agent CLIs   │
                          │  Database   │        │ Claude/OpenCode│
                          └─────────────┘        └───────────────┘
```

## 功能特性

- **任务管理**: 创建、编辑、删除任务，支持优先级排序
- **客户端管理**: 注册和管理执行客户端
- **执行历史**: 查看任务执行结果和日志
- **多 Agent 支持**: 支持 Claude Code、OpenCode，可扩展
- **并发控制**: 同一项目同时只能执行一个任务

## 快速开始

### 1. 启动服务端

```bash
cd server

# 安装依赖
pip install -r requirements.txt

# 启动服务
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

服务端 API 文档: http://localhost:8000/docs

### 2. 启动 Web 前端

```bash
cd web

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

Web 界面: http://localhost:3000

### 3. 注册客户端

在 Web 界面的 "Clients" 页面创建新客户端，获取 `client_id` 和 `token`。

### 4. 启动客户端

```bash
cd client

# 设置环境变量
export TASKPIE_SERVER_URL=http://localhost:8000
export TASKPIE_CLIENT_ID=<your-client-id>
export TASKPIE_CLIENT_TOKEN=<your-token>
export TASKPIE_CLIENT_NAME="my-client"

# 运行客户端
python main.py
```

## 配置

### 服务端环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| - | - | 数据库自动创建在 `./taskpie.db` |

### 客户端环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| TASKPIE_SERVER_URL | http://localhost:8000 | 服务端地址 |
| TASKPIE_CLIENT_ID | - | 客户端 ID (必需) |
| TASKPIE_CLIENT_TOKEN | - | 客户端 Token |
| TASKPIE_CLIENT_NAME | default-client | 客户端名称 |
| TASKPIE_POLL_INTERVAL | 5 | 轮询间隔(秒) |
| TASKPIE_WORK_DIR | ~/.task-pie/workspace | 工作目录 |
| TASKPIE_CLAUDE_PATH | claude | Claude Code CLI 路径 |
| TASKPIE_OPENCODE_PATH | opencode | OpenCode CLI 路径 |

## API 接口

### 任务管理

- `GET /api/tasks` - 获取任务列表
- `POST /api/tasks` - 创建任务
- `GET /api/tasks/{id}` - 获取任务详情
- `PUT /api/tasks/{id}` - 更新任务
- `DELETE /api/tasks/{id}` - 删除任务

### 客户端管理

- `GET /api/clients` - 获取客户端列表
- `POST /api/clients` - 注册客户端
- `PUT /api/clients/{id}` - 更新客户端
- `DELETE /api/clients/{id}` - 删除客户端
- `POST /api/clients/{id}/heartbeat` - 心跳

### 任务执行

- `GET /api/poll?client_id={id}` - 轮询获取任务
- `POST /api/report` - 上报执行结果

### 历史记录

- `GET /api/history` - 获取执行历史
- `GET /api/history/{id}` - 获取历史详情

## 扩展 Agent CLI

在 `client/agents/` 目录下创建新的适配器:

```python
from client.agents.base import BaseAgent, ExecutionResult

class MyAgent(BaseAgent):
    name = "my_agent"

    async def execute(self, prompt: str, work_dir: str, timeout: int = 3600, **kwargs) -> ExecutionResult:
        command = ["my-cli", "--prompt", prompt]
        return await self._run_command(command, work_dir, timeout)
```

然后在 `client/agents/__init__.py` 中注册:

```python
AGENTS["my_agent"] = MyAgent
```

## License

MIT