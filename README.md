# CareerPilot AI

An Autonomous AI Career Execution Platform built with Django, Django REST Framework, React, and a modular AI Engine.

## Project Structure

- `backend/` — Django & DRF REST API (`config` + modular domain apps)
- `frontend/` — React + Tailwind CSS client (upcoming)
- `ai_engine/` — Multi-agent orchestration & specialized agents (upcoming)

## Backend Setup

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
cd backend
python manage.py migrate
python manage.py runserver
```

Health check: `GET http://127.0.0.1:8000/api/health/`
