# AGENTS.md - Coding Agent Guidelines for Task-Pie

## Project Overview

Task-Pie is an Agent CLI task scheduling system with three components:
- **Web Frontend**: React SPA with TypeScript + Vite (`/web`)
- **Server**: FastAPI REST API with SQLAlchemy (`/server`)
- **Client**: Python async client for task execution (`/client`)

Architecture: Web Frontend ↔ Server API ↔ Client ↔ Agent CLIs (Claude Code, OpenCode)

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

No test/lint commands configured. TypeScript compiler provides type checking.

### Server (`/server`)

```bash
cd server
pip install -r requirements.txt              # Install dependencies
uvicorn app.main:app --reload --port 8000    # Start dev server
```

No test framework configured. API docs available at `/docs` when running.

### Client (`/client`)

```bash
cd client
# Set environment variables first:
export TASKPIE_SERVER_URL=http://localhost:8000
export TASKPIE_CLIENT_ID=<client-id>
export TASKPIE_CLIENT_TOKEN=<token>
python main.py           # Run client
python main.py --register --name "my-client"  # Register new client
```

---

## Code Style Guidelines

### TypeScript/React (Web)

**Imports**
- Group imports: external libraries first, then internal modules
- Use named imports from barrel files: `import { Task } from '../api'`
- Use relative paths for internal imports

**Formatting**
- Single quotes for strings
- No trailing commas in imports
- 2-space indentation

**Types**
- Use `interface` for object shapes, `type` for unions/primitives
- Use `Optional<T>` style with `| null` for nullable fields
- Avoid `any`; use `unknown` when type is truly unknown
- TypeScript strict mode is enabled with `noUnusedLocals`, `noUnusedParameters`

**Components**
- Functional components with hooks
- Named exports: `export default function ComponentName()`
- Destructure props in function signature

**Error Handling**
- Use try/catch with async operations
- Log errors with `console.error()`
- Show user-friendly messages in UI

**Naming**
- Components: PascalCase (`Tasks.tsx`)
- Functions/variables: camelCase
- Constants: SCREAMING_SNAKE_CASE for global, camelCase for local
- Files: PascalCase for components, camelCase for utilities

### Python (Server & Client)

**Imports**
- Standard library first, then third-party, then local
- Use absolute imports from project root: `from app.models import Task`
- One import per line for clarity

**Formatting**
- Double quotes for strings
- 4-space indentation
- Max line length: 100 characters
- Blank lines between class methods, after imports

**Types**
- Use type hints on all function signatures
- Use `Optional[T]` for optional parameters/returns
- Use `list[T]`, `dict[str, T]` instead of `List`, `Dict` (Python 3.10+)
- Pydantic models for API schemas

**Classes**
- Use dataclasses for simple data containers
- Use Pydantic `BaseModel` for API schemas
- SQLAlchemy models in `models/` directory

**Error Handling**
- Use specific exceptions with descriptive messages
- FastAPI: raise `HTTPException` with status_code and detail
- Client: catch exceptions, return `ExecutionResult` with error

**Naming**
- Classes: PascalCase (`TaskPoller`, `ExecutionResult`)
- Functions/variables: snake_case (`get_task`, `task_id`)
- Constants: SCREAMING_SNAKE_CASE (`TASK_STATUS`)
- Private methods: prefix with underscore (`_run_command`)

**Docstrings**
- Use triple-double quotes
- Include Args, Returns sections for complex functions
- One-line docstrings for simple functions

### API Patterns

**FastAPI Routes** (`server/app/api/`)
- Use APIRouter with prefix: `router = APIRouter(prefix="/api/tasks")`
- Pydantic schemas for request/response: `response_model=TaskResponse`
- Use `Depends(get_db)` for database sessions
- Return dicts for simple responses, models for complex ones

**React API Client** (`web/src/api/`)
- Axios with base URL `/api`
- Export typed API objects: `taskApi`, `clientApi`, `historyApi`
- Use `Partial<T>` for update payloads

---

## Project Structure

```
task-pie/
├── web/                    # React frontend
│   ├── src/
│   │   ├── api/           # API client
│   │   ├── pages/         # Page components
│   │   ├── App.tsx        # Main app with routing
│   │   └── main.tsx       # Entry point
│   └── package.json
├── server/                 # FastAPI backend
│   ├── app/
│   │   ├── api/           # Route handlers
│   │   ├── models/        # SQLAlchemy models
│   │   ├── main.py        # FastAPI app
│   │   ├── database.py    # DB setup
│   │   └── schemas.py     # Pydantic models
│   └── requirements.txt
├── client/                 # Task execution client
│   ├── agents/            # Agent CLI adapters
│   ├── main.py            # Entry point
│   ├── poller.py          # Task polling
│   └── executor.py        # Task execution
└── README.md
```

---

## Key Patterns

### Adding a new API endpoint (Server)
1. Create/update Pydantic schema in `schemas.py`
2. Add route handler in appropriate `api/*.py` file
3. Update SQLAlchemy model if needed in `models/`

### Adding a new page (Web)
1. Create component in `pages/`
2. Add Route in `App.tsx`
3. Add NavLink in sidebar if needed
4. Add API types/functions in `api/index.ts` if needed

### Adding a new Agent CLI (Client)
1. Create new adapter in `client/agents/` extending `BaseAgent`
2. Register in `client/agents/__init__.py`
3. Add agent type to `server/app/models/task.py` enum if needed

---

## Environment Variables

**Server**: None required (SQLite DB auto-created at `./taskpie.db`)

**Client**:
- `TASKPIE_SERVER_URL` - Server URL (default: http://localhost:8000)
- `TASKPIE_CLIENT_ID` - Client ID (required)
- `TASKPIE_CLIENT_TOKEN` - Auth token
- `TASKPIE_CLIENT_NAME` - Display name
- `TASKPIE_POLL_INTERVAL` - Polling seconds (default: 5)
- `TASKPIE_WORK_DIR` - Working directory (default: ~/.task-pie/workspace)