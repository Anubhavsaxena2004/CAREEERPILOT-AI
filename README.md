# CareerPilot AI

An Autonomous AI Career Execution Platform that helps students manage resumes, build structured candidate profiles, discover opportunities, research companies, compute evidence-based match scores, draft personalized cold emails (with human approval), prepare application autofill mappings, and track applications.

## Features

- **JWT Authentication:** Email-based registration, login, token refresh, and per-user data isolation.
- **Resume Upload & Extraction:** PDF upload validation (type, signature, 5 MB limit), SHA-256 deduplication, and text extraction via PyMuPDF.
- **Candidate Profile:** Reusable profile per user storing skills, education, experience, projects, preferred roles, and preferred location.
- **Opportunity Discovery:** Configurable providers (`remotive`, `arbeitnow`, and explicit `sample` source) with normalization, deduplication, and filtering.
- **Evidence-Based Matching:** Skill overlap and gap analysis against opportunity requirements with clear explanations.
- **Company Research:** Public web page metadata & technology extraction via `requests` + `BeautifulSoup`.
- **Outreach & Human Approval:** Personalized `EmailDraft` generation using candidate projects and company research, requiring explicit user approval before any sending.
- **Application Autofill & Tracker:** Field-mapping review, duplicate application prevention, and status tracking (`draft`, `ready_for_review`, `submitted`, `interview`, `rejected`, `offer`).
- **Agent Logs:** Per-user `AgentExecution` and `WorkflowHistory` audit trail.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router v7, Axios, Lucide Icons, Vitest
- **Backend:** Python 3.14, Django 5.2, Django REST Framework, SimpleJWT, django-cors-headers, PyMuPDF, BeautifulSoup4, Requests
- **Database:** SQLite (`backend/db.sqlite3`, schema designed for PostgreSQL compatibility)
- **AI Engine:** Modular `ai_engine/` with 5 foundational agents (`ProfileAgent`, `DiscoveryAgent`, `ResearchAgent`, `OutreachAgent`, `ApplicationAgent`) and `CareerPilotOrchestrator`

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
│   ├── prompts/
│   ├── orchestrator.py
│   └── tests.py
├── backend/
│   ├── config/          # Settings, root URLs, health check, schema tests
│   ├── accounts/        # Custom User model & JWT auth APIs
│   ├── candidates/      # CandidateProfile model & APIs
│   ├── resumes/         # Resume model, PyMuPDF extraction & upload API
│   ├── companies/       # Company model & BeautifulSoup research API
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
Update `DJANGO_SECRET_KEY` and any optional provider/API variables in `.env`.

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
.\.venv\Scripts\python.exe -m unittest ai_engine.tests -v

# Django Backend Tests
cd backend
..\.venv\Scripts\python.exe manage.py check
..\.venv\Scripts\python.exe manage.py test -v 2

# React Frontend Tests & Production Build
cd frontend
npm test
npm run build
```
