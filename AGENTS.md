# AGENTS.md - Coding Agent Guidelines for Task-Pie

## Project Overview

Task-Pie is an Agent CLI task scheduling system with three components:
- **Web Frontend**: React SPA with TypeScript + Vite (`/web`)
- **Server**: FastAPI REST API with SQLAlchemy (`/server`)
- **Client**: Python async client for task execution (`/client`)

Architecture: Web Frontend ↔ Server API ↔ Client ↔ Agent CLIs (Claude Code, OpenCode)

**Server Port**: 8100 (API docs at http://localhost:8100/docs)

---

## Build/Lint/Test Commands

### Web Frontend (`/web`)

```bash
cd web
npm install          # Install dependencies
npm run dev          # Start dev server (port 3000)
npm run build        # Type-check and build for production
npm run preview      # Preview production build
```

No test/lint commands. TypeScript strict mode with `noUnusedLocals`, `noUnusedParameters`.

### Server (`/server`)

```bash
cd server
pip install -r requirements.txt                    # Install dependencies
uvicorn app.main:app --reload --port 8100         # Start dev server
```

No test framework. API docs at `/docs` when running.

### Client (`/client`)

```bash
cd client
export TASKPIE_SERVER_URL=http://localhost:8100
export TASKPIE_CLIENT_ID=<client-id>
export TASKPIE_CLIENT_TOKEN=<token>
python main.py                                     # Run client
python main.py --register --name "my-client"       # Register new client
```

### Database Migrations

When modifying SQLAlchemy models, update the SQLite database:

```bash
cd server
sqlite3 taskpie.db "ALTER TABLE tasks ADD COLUMN new_field TYPE;"
```

---

## Code Style Guidelines

### TypeScript/React (Web)

**Imports**
- External libraries first, then internal modules
- Named imports: `import { Task } from '../api'`
- Relative paths for internal imports

**Formatting**
- Single quotes for strings
- 2-space indentation
- No trailing commas in imports

**Types**
- `interface` for objects, `type` for unions/primitives
- Use `| null` for nullable fields
- Avoid `any`; use `unknown` when needed

**Components**
- Functional components with hooks
- Named exports: `export default function ComponentName()`
- Destructure props in function signature

**Naming**
- Components: PascalCase (`Tasks.tsx`)
- Functions/variables: camelCase
- Constants: SCREAMING_SNAKE_CASE (global), camelCase (local)

**Styling**
- Tailwind CSS with custom classes in `index.css`
- Use `clsx` for conditional classes
- Status badges: `status-badge status-{status}`

### Python (Server & Client)

**Imports**
- Standard library, then third-party, then local
- Absolute imports: `from app.models import Task`

**Formatting**
- Double quotes for strings
- 4-space indentation
- Max line length: 100 characters

**Types**
- Type hints on all function signatures
- `Optional[T]` for optional parameters
- `list[T]`, `dict[str, T]` (Python 3.10+)
- Pydantic models for API schemas

**Naming**
- Classes: PascalCase (`TaskPoller`)
- Functions/variables: snake_case (`get_task`)
- Constants: SCREAMING_SNAKE_CASE
- Private methods: prefix `_` (`_run_command`)

**Datetime Handling**
```python
from datetime import datetime, timezone
# Always use timezone-aware datetimes
now = datetime.now(timezone.utc)  # NOT datetime.utcnow()
```

**Path Handling**
```python
import os
# Always expand ~ in paths
work_dir = os.path.expanduser(work_dir)
```

---

## Key Patterns

### Adding a Task Model Field

1. Add field to `server/app/models/task.py`
2. Add to `TaskCreate`, `TaskUpdate`, `TaskResponse` in `schemas.py`
3. Add to `TaskPollData` if needed for client
4. Update database: `sqlite3 taskpie.db "ALTER TABLE tasks ADD COLUMN field TYPE;"`
5. Update `web/src/api/index.ts` Task interface
6. Update forms in `web/src/pages/TaskEdit.tsx`

### Adding an API Endpoint

1. Create/update Pydantic schema in `schemas.py`
2. Add route handler in `api/*.py`
3. Use `response_model=SchemaName` for typed responses

### Adding a Web Page

1. Create component in `pages/`
2. Add Route in `App.tsx`
3. Add NavLink in sidebar
4. Add API functions in `api/index.ts` if needed

### Adding an Agent CLI

1. Create adapter in `client/agents/` extending `BaseAgent`
2. Register in `client/agents/__init__.py`
3. Parse JSON output to reduce log size

---

## Project Structure

```
task-pie/
├── web/src/
│   ├── api/index.ts         # API client & types
│   ├── pages/               # Page components
│   ├── App.tsx              # Routes & layout
│   └── index.css            # Tailwind + custom styles
├── server/app/
│   ├── api/                 # Route handlers
│   ├── models/              # SQLAlchemy models
│   ├── schemas.py           # Pydantic models
│   └── main.py              # FastAPI app
├── client/
│   ├── agents/              # Agent CLI adapters
│   ├── executor.py          # Task execution
│   └── poller.py            # Task polling
└── SKILL.md                 # Task management skill for agents
```

---

## Environment Variables

**Client**:
- `TASKPIE_SERVER_URL` - Server URL (default: http://localhost:8000)
- `TASKPIE_CLIENT_ID` - Client ID (required)
- `TASKPIE_CLIENT_TOKEN` - Auth token
- `TASKPIE_OPENCODE_PATH` - Path to opencode CLI

---

## Important Notes

- **Timeout**: Frontend displays in minutes, backend stores in seconds
- **Git Operations**: Tasks support `auto_commit` and `auto_push` flags
- **Timezone**: All datetimes stored as UTC, use `datetime.now(timezone.utc)`
- **Path Expansion**: Always use `os.path.expanduser()` for paths with `~`
- **Concurrent Execution**: Same project cannot have concurrent tasks