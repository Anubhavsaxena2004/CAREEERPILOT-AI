# CareerPilot AI

**CareerPilot AI** is an AI-powered career development and job assistance platform designed for students and early-career job seekers. It brings together resume extraction, structured candidate profiling, opportunity discovery, company research, AI project planning, interview answer coaching, and human-approved outreach in a single workspace.

---

## Table of Contents

1. [Features](#features)
2. [Technology Stack](#technology-stack)
3. [UI / UX Design](#ui--ux-design)
4. [Project Structure](#project-structure)
5. [Installation & Setup](#installation--setup)
6. [Environment Variables](#environment-variables)
7. [Screenshots](#screenshots)
8. [Security](#security)
9. [Future Improvements](#future-improvements)
10. [Contributing & License](#contributing--license)

---

## Features

| Feature | Route | Description |
| --- | --- | --- |
| **Dashboard** | `/dashboard` | Personalized mission control showing application metrics, discovered jobs, pending approvals, top match cards, and recent agent activity. |
| **Opportunities** | `/opportunities` | Discover roles from supported job providers (Greenhouse, Adzuna, Jooble, Remotive, Arbeitnow, plus clearly labeled demo/sample data), filter listings, inspect company research, and compute evidence-based match scores. |
| **Applications** | `/applications` | Track application statuses (`draft`, `ready_for_review`, `pending`, `submitted`, `contacted`, `interview`, `rejected`, `offer`) with duplicate prevention. |
| **Approvals** | `/approvals` | Review AI-generated outreach drafts and application autofill field mappings before any action is taken. |
| **Portfolio Pathfinder** | `/pathfinder` | Generates 3–5 personalized, non-repetitive project ideas from your skills and target role, plus detailed engineering blueprints (roadmap, milestones, DB schema, portfolio summary, and copyable `README.md` starter). |
| **AnswerAce** | `/answerace` | Generates unique `Technical`, `Behavioral`, and `Situational` interview questions, evaluates your actual answer (0–100 score, strengths, gaps, STAR framework analysis), and provides a truthful improved sample without inventing fake metrics. |
| **Network Navigator** | `/network` | Discovers curated demo contacts (clearly marked as unverified demo data), drafts 5 types of personalized outreach messages, tracks follow-up dates/statuses, and sends approved emails via Gmail SMTP. |
| **Profile** | `/profile` | Upload PDF resumes (extracted via PyMuPDF) and manage structured Education, Experience, Projects, Skills, and Career Preferences without editing raw JSON. |

> **Current Scope Notes:**
> - **Network Navigator** uses a curated demo contact dataset (`is_demo: true`) rather than scraping LinkedIn or external social networks.
> - **Application Autofill** inspects supported public forms and maps candidate fields for user review; it does not auto-submit applications or bypass CAPTCHAs/auth walls.

---

## Technology Stack

- **Frontend:** React 18, Vite 6, React Router v7, Tailwind CSS 3, Axios, Lucide React, Vitest + React Testing Library
- **Backend:** Python 3, Django 5, Django REST Framework, SimpleJWT (`djangorestframework-simplejwt`), `django-cors-headers`, `python-dotenv`, `dj-database-url`
- **Database:** SQLite (`backend/db.sqlite3`) for local development; PostgreSQL-compatible schema (`psycopg[binary]`)
- **AI & Extraction:** Google Gemini API (`GEMINI_API_KEY`, `GEMINI_API_KEY_2`, `GEMINI_API_KEY_3` rotation), optional OpenAI API, `httpx`, `pydantic`, `PyMuPDF`, `BeautifulSoup4`, `requests`
- **Email Delivery:** Python `smtplib` (`STARTTLS` on port 587 / `SMTP_SSL`) configured for Gmail SMTP with explicit user approval

---

## UI / UX Design

- **Modern Minimal SaaS Interface:** Built with `Inter` typography, light neutral canvas (`#F7F7F7`), crisp white surfaces (`#FFFFFF`), and subtle borders (`#EAEAEA`).
- **Brand Palette:** Lime green primary actions and active navigation (`#A7F36B`), deep forest accents (`#287A3D`), and dark green-black feature cards (`#111A14`).
- **Consistent Layout:** Collapsible responsive sidebar navigation, mobile bottom bar, reusable `Card` / `Badge` / `Button` / `Alert` primitives, and loading/empty/error states.

---

## Project Structure

```text
CAREERPILOT AI/
├── ai_engine/                  # Modular AI agents, schemas, prompts, and services
│   ├── agents/                 # Profile, Discovery, Research, Outreach, Application agents
│   ├── prompts/                # Prompt templates
│   ├── schemas/                # Pydantic input/output contracts
│   ├── services/               # Provider clients, Gemini rotation, career_tools.py
│   └── orchestrator.py         # Multi-stage workflow coordinator
├── backend/                    # Django + DRF REST API
│   ├── config/                 # Settings, root URLs, health check
│   ├── accounts/               # Custom email User model, JWT auth, seed_demo_data
│   ├── candidates/             # CandidateProfile model & APIs
│   ├── resumes/                # PDF upload & PyMuPDF text extraction
│   ├── companies/              # Company research & BeautifulSoup scraper
│   ├── opportunities/          # Opportunity discovery & MatchResult scoring
│   ├── outreach/               # EmailDraft generation & approval workflow
│   ├── applications/           # Application autofill mapping & status tracker
│   ├── agents/                 # AgentExecution audit logs
│   ├── workflows/              # WorkflowHistory tracking
│   ├── career_tools/           # Portfolio Pathfinder, AnswerAce, Network Navigator & SMTP
│   └── manage.py
├── frontend/                   # React + Vite + Tailwind CSS SPA
│   ├── src/
│   │   ├── components/         # Layout, ProtectedRoute, UI primitives, profile cards
│   │   ├── hooks/              # AuthContext & useAuth
│   │   ├── pages/              # Dashboard, Opportunities, Pathfinder, AnswerAce, Network, Profile, etc.
│   │   ├── services/           # Axios client with JWT refresh & domain API helpers
│   │   └── App.jsx
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── .env.example                # Backend & AI environment template
├── .gitignore
├── README.md
└── requirements.txt
```

---

## Installation & Setup

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd "CAREERPILOT AI"
```

### 2. Backend Setup (Django)
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
```
Edit `.env` to add your `DJANGO_SECRET_KEY`, Gemini API key(s), and optional Gmail SMTP settings, then run migrations:
```powershell
cd backend
python manage.py migrate
# Optional: seed local demo data (demo@careerpilot.ai / Demo@12345)
python manage.py seed_demo_data
python manage.py runserver 127.0.0.1:8000
```

### 3. Frontend Setup (React + Vite)
In a new terminal:
```powershell
cd frontend
npm install
npm run dev
```

### 4. Access & Test the Application
- **Frontend:** `http://localhost:5173`
- **Backend API Health Check:** `http://127.0.0.1:8000/api/health/`

Run automated tests:
```powershell
# AI Engine tests
.\.venv\Scripts\python.exe -m unittest discover -s ai_engine -v

# Django backend tests
cd backend
..\.venv\Scripts\python.exe manage.py test -v 2

# Frontend Vitest tests & production build
cd frontend
npm test
npm run build
```

---

## Environment Variables

Copy `.env.example` to `.env` in the repository root (and optionally `frontend/.env.example` to `frontend/.env.local`). Never commit `.env` files with real credentials.

| Variable | Purpose | Example / Default |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | Django cryptographic signing key | `replace-with-random-secret-key` |
| `DJANGO_DEBUG` | Enable debug mode locally | `True` |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated allowed hosts | `localhost,127.0.0.1` |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173` |
| `JWT_ACCESS_TOKEN_LIFETIME_MINUTES` | JWT access token lifetime | `60` |
| `JWT_REFRESH_TOKEN_LIFETIME_DAYS` | JWT refresh token lifetime | `7` |
| `GEMINI_API_KEY` | Primary Google Gemini API key | `""` |
| `GEMINI_API_KEY_2` | Secondary Gemini key for rotation/failover | `""` |
| `GEMINI_API_KEY_3` | Tertiary Gemini key for rotation/failover | `""` |
| `GEMINI_MODEL` | Gemini model identifier | `gemini-2.5-flash` |
| `OPENAI_API_KEY` | Optional OpenAI API key | `""` |
| `OPENAI_MODEL` | Optional OpenAI model | `gpt-4o-mini` |
| `ADZUNA_APP_ID` / `ADZUNA_APP_KEY` / `ADZUNA_COUNTRY` | Optional Adzuna job search credentials | `in` |
| `JOOBLE_API_KEY` / `JOOBLE_HOST` | Optional Jooble job search credentials | `in.jooble.org` |
| `TAVILY_API_KEY` | Optional Tavily web search key for company research | `""` |
| `HUNTER_API_KEY` | Optional Hunter.io key for outreach contact suggestions | `""` |
| `SMTP_HOST` | Gmail SMTP server host | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port (`587` for STARTTLS) | `587` |
| `SMTP_SECURE` | `false` for STARTTLS, `true` for SSL | `false` |
| `SMTP_PROTOCOL` | Mail transport protocol | `smtp` |
| `SMTP_USER` | Your Gmail address | `your_email@gmail.com` |
| `SMTP_PASS` | Your 16-digit Google App Password | `""` |
| `SMTP_FROM` | Sender email address | `your_email@gmail.com` |
| `VITE_API_BASE_URL` | Frontend API base path (`frontend/.env.local`) | `/api` |
| `VITE_API_TARGET` | Vite dev proxy target (`frontend/.env.local`) | `http://127.0.0.1:8000` |
| `VITE_ENABLE_DEMO_MODE` | Show Demo Mode login helper | `true` |

---

## Screenshots

> Add captured screenshots to `docs/screenshots/` and link them below.

- **Dashboard:** `<!-- Placeholder: ![Dashboard](docs/screenshots/dashboard.png) -->`
- **Portfolio Pathfinder:** `<!-- Placeholder: ![Portfolio Pathfinder](docs/screenshots/portfolio-pathfinder.png) -->`
- **AnswerAce:** `<!-- Placeholder: ![AnswerAce](docs/screenshots/answerace.png) -->`
- **Network Navigator:** `<!-- Placeholder: ![Network Navigator](docs/screenshots/network-navigator.png) -->`
- **Profile:** `<!-- Placeholder: ![Profile](docs/screenshots/profile.png) -->`

---

## Security

- **Backend-Only Secrets:** All Gemini, job-board, search, and SMTP credentials are read strictly on the backend from `.env` and are never exposed in frontend bundles or API responses.
- **Human-in-the-Loop Approval:** Emails and job applications are never sent or submitted automatically; explicit user review and approval are required.
- **Git Hygiene:** `.gitignore` excludes `*.env`, `.env*`, `frontend/.env*`, `db.sqlite3`, `.venv/`, and `node_modules/`.
- **Per-User Data Isolation:** All profile, resume, match, draft, application, blueprint, interview, and network endpoints require JWT authentication and filter records by `request.user`.

---

## Future Improvements

- **Advanced Career Analytics:** Longitudinal skill-gap trends and application funnel conversion metrics.
- **Richer AI Personalization:** LangGraph-backed multi-step agent orchestration with deeper resume-to-role tailoring.
- **Improved Job Matching:** Semantic embedding similarity alongside skill-overlap scoring.
- **Interview Performance Tracking:** Category-by-category score progression charts and timed mock interview mode.
- **Networking Enhancements:** Calendar reminders for follow-ups and verified external contact integrations.

---

## Contributing & License

### Contributing
1. Fork the repository and create a feature branch (`git checkout -b feat/your-feature`).
2. Run backend (`python manage.py test`) and frontend (`npm test && npm run build`) checks before committing.
3. Open a pull request describing your changes clearly.

### License
No `LICENSE` file has been added to this repository yet. Please select and add an open-source license (such as MIT or Apache-2.0) before public distribution.
