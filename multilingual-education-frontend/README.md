# Uplift + Kaizen AI (Unified Frontend & Backend)

This folder contains both the **React + Vite frontend** and the **Kaizen-AI Python FastAPI backend** (`backend/`).

## Project Structure

- `src/` — React frontend (Dashboard, Courses & Concepts, Course Registration, Kaizen AI Chat, Assessments, Recommendations, Progress, Profile)
- `backend/` — FastAPI + RAG + SQLite sessions backend (`src/backend/`, `src/data/`, `tests/`, `requirements.txt`, `.env`)

## Running Locally

### 1. Start the Backend (port 8080)

```powershell
# First-time setup (already created if backend/.venv exists):
# python -m venv backend\.venv
# backend\.venv\Scripts\pip install -r backend\requirements.txt

npm run backend
```

### 2. Start the Frontend (Vite dev server)

```powershell
npm install
npm run dev
```

Vite proxies `/api/*` requests directly to `http://127.0.0.1:8080`.

### 3. Run Tests & Lint

```powershell
npm run backend:test
npm run lint
npm run build
```
