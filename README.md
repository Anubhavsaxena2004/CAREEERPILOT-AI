# CareerPilot AI

An Autonomous AI Career Execution Platform that helps students manage resumes, build structured candidate profiles, discover opportunities, research companies, compute evidence-based match scores, draft personalized cold emails (with human approval), prepare application autofill mappings, and track applications.

## Features

- **JWT Authentication:** Email-based registration, login, token refresh, and per-user data isolation.
- **Resume Upload & Extraction:** PDF upload validation (type, signature, 5 MB limit), SHA-256 deduplication, and text extraction via PyMuPDF. Profile fields the user has left empty are filled from the resume.
- **Candidate Profile:** Reusable profile per user storing skills, education, experience, projects, preferred roles, and preferred location.
- **Opportunity Discovery:** Configurable providers (`greenhouse`, `adzuna`, `jooble`, `remotive`, `arbeitnow`, and explicit `sample` source) with normalization, deduplication, and filtering.
- **Evidence-Based Matching:** Skill overlap and gap analysis against opportunity requirements with clear explanations.
- **Company Research:** Reads the company's public website, detects its technologies, and compares them with the user's skills.
- **Outreach & Human Approval:** Personalized `EmailDraft` generation using candidate projects and company research, requiring explicit user approval before any sending.
- **Application Autofill & Tracker:** Shows the questions on the employer's Greenhouse form with known facts filled in, duplicate application prevention, and status tracking (`draft`, `ready_for_review`, `submitted`, `interview`, `rejected`, `offer`).
- **Agent Logs:** Per-user `AgentExecution` and `WorkflowHistory` audit trail.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide Icons, Vitest
- **Backend:** Python 3.14, Django 5.2, Django REST Framework, SimpleJWT, django-cors-headers, PyMuPDF, BeautifulSoup4, Requests
- **Database:** SQLite (`backend/db.sqlite3`, schema designed for PostgreSQL compatibility)
- **AI Engine:** Modular `ai_engine/` with 5 agents and `CareerPilotOrchestrator`, built on HTTPX and Pydantic

## The Agents

Every agent works without API keys. A key switches on the extra provider next to it.

| Agent | What it does | Optional keys |
| --- | --- | --- |
| `ProfileAgent` | Turns resume text into a structured profile. Without a key, a built-in parser finds skills and roles only. | `GEMINI_API_KEY` or `OPENAI_API_KEY` |
| `DiscoveryAgent` | Searches public Greenhouse boards, Adzuna and Jooble, removes duplicates, and ranks jobs by skills. | `ADZUNA_APP_ID` and `ADZUNA_APP_KEY`, `JOOBLE_API_KEY` |
| `ResearchAgent` | Reads a company's public website and explains how the candidate matches. | `BRAVE_SEARCH_API_KEY` or `TAVILY_API_KEY`, `GEMINI_API_KEY` |
| `OutreachAgent` | Drafts an email from the skills and project that fit the role. With a Hunter.io key it also suggests who to contact. It never sends anything. | `GEMINI_API_KEY`, `HUNTER_API_KEY` |
| `ApplicationAgent` | Reads a job's public form, fills in known facts, and lists what the user must answer. | None |

Applications are never submitted automatically. Greenhouse and Lever only accept them through their APIs with a key that belongs to the employer, so the user submits the form on the employer's site.

Each agent file offers the same three entry points: an async `run_*()` function, a `*_node()` for LangGraph, and a class whose blocking `run()` is what the backend calls.

## Architecture & Folder Structure

```text
CAREERPILOT AI/
├── ai_engine/
│   ├── agents/
│   │   ├── profile_agent.py
│   │   ├── discovery_agent.py
│   │   ├── research_agent.py
│   │   ├── outreach_agent.py
│   │   └── application_agent.py
│   ├── schemas/         # Typed inputs and outputs of each agent
│   ├── services/        # Providers, parsers and analysis the agents use
│   ├── prompts/
│   ├── orchestrator.py
│   └── test*.py
├── backend/
│   ├── config/          # Settings, root URLs, health check, schema tests
│   ├── accounts/        # Custom User model & JWT auth APIs
│   ├── candidates/      # CandidateProfile model & APIs
│   ├── resumes/         # Resume model, PyMuPDF extraction & upload API
│   ├── companies/       # Company model & research API
│   ├── opportunities/   # Opportunity & MatchResult models, discovery & matching APIs
│   ├── outreach/        # EmailDraft model, generation & approval APIs
│   ├── applications/    # Application model, autofill & tracker APIs
│   ├── agents/          # AgentExecution model & logs API
│   ├── workflows/       # WorkflowHistory model
│   └── manage.py
├── frontend/
│   ├── src/
│   │   ├── components/  # Layout, ProtectedRoute, UI primitives
│   │   ├── hooks/       # AuthContext & useAuth
│   │   ├── pages/       # 12 application pages
│   │   ├── services/    # Axios API client & domain services
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── .env.example
├── .gitignore
├── README.md
└── requirements.txt
```

## Setup & Installation

### 1. Environment Configuration
```powershell
copy .env.example .env
```
Update `DJANGO_SECRET_KEY` and any optional provider/API variables in `.env`. A variable that is already set in Windows takes priority over the value in `.env`.

### 2. Backend Installation & Migrations
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
cd backend
python manage.py migrate
```

### 3. Frontend Installation
```powershell
cd frontend
npm install
```

## Running the Application

Start both servers in separate terminals:

```powershell
# Terminal 1 — Django Backend (http://127.0.0.1:8000)
.\.venv\Scripts\Activate.ps1
cd backend
python manage.py runserver
```

```powershell
# Terminal 2 — React Frontend (http://localhost:5173)
cd frontend
npm run dev
```

## Running Tests

```powershell
# AI Engine Unit Tests
.\.venv\Scripts\python.exe -m unittest discover -s ai_engine -t . -v

# Django Backend Tests
cd backend
..\.venv\Scripts\python.exe manage.py check
..\.venv\Scripts\python.exe manage.py test -v 2

# React Frontend Tests & Production Build (the tests need Node 22.13+ or 24+)
cd frontend
npm test
npm run build
```
