"""AI service layer for Portfolio Pathfinder, AnswerAce, and Network Navigator.

Supports Gemini API key rotation across GEMINI_API_KEY, GEMINI_API_KEY_2, and
GEMINI_API_KEY_3 (plus OPENAI_API_KEY if configured), with honest deterministic
fallbacks when no LLM key is available. Never logs or exposes API keys.
"""

import json
import os
import random
import re
import threading
import uuid

import httpx

_KEY_LOCK = threading.Lock()
_KEY_CURSOR = 0


def _strip_json_fences(raw: str) -> str:
    cleaned = raw.strip()
    match = re.search(r"```(?:json)?\s*(\{.*\}|\[.*\])\s*```", cleaned, re.DOTALL)
    if match:
        return match.group(1)
    return cleaned


def get_configured_gemini_keys() -> list[str]:
    """Return configured Gemini API keys in priority/rotation order without duplicates."""
    candidates = [
        os.getenv("GEMINI_API_KEY", "").strip(),
        os.getenv("GEMINI_API_KEY_2", "").strip(),
        os.getenv("GEMINI_API_KEY_3", "").strip(),
    ]
    seen: set[str] = set()
    keys: list[str] = []
    for key in candidates:
        if key and key not in seen:
            seen.add(key)
            keys.append(key)
    return keys


def _ordered_gemini_keys() -> list[str]:
    """Rotate starting key across requests so all configured keys are utilized."""
    global _KEY_CURSOR
    keys = get_configured_gemini_keys()
    if len(keys) <= 1:
        return keys
    with _KEY_LOCK:
        start = _KEY_CURSOR % len(keys)
        _KEY_CURSOR += 1
    return keys[start:] + keys[:start]


def _call_llm_json(
    system_prompt: str,
    user_prompt: str,
    *,
    temperature: float = 0.4,
) -> tuple[dict | None, str | None]:
    """Call Gemini (with key rotation/failover) or OpenAI and return (parsed_json, error_msg)."""
    last_error: str | None = None
    gemini_keys = _ordered_gemini_keys()
    gemini_model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip() or "gemini-2.5-flash"

    if gemini_keys:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{gemini_model}:generateContent"
        for api_key in gemini_keys:
            try:
                with httpx.Client(timeout=25.0) as client:
                    resp = client.post(
                        url,
                        headers={"x-goog-api-key": api_key},
                        json={
                            "contents": [
                                {
                                    "parts": [
                                        {"text": f"{system_prompt}\n\nINPUT:\n{user_prompt}"}
                                    ]
                                }
                            ],
                            "generationConfig": {
                                "temperature": temperature,
                                "responseMimeType": "application/json",
                            },
                        },
                    )
                if resp.status_code in (429, 403, 401):
                    last_error = f"Gemini quota or auth error (HTTP {resp.status_code})."
                    continue
                resp.raise_for_status()
                content = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(_strip_json_fences(content))
                if isinstance(parsed, dict):
                    return parsed, None
            except httpx.TimeoutException:
                last_error = "Gemini request timed out."
            except httpx.HTTPStatusError as exc:
                last_error = f"Gemini HTTP error ({exc.response.status_code})."
            except Exception:
                last_error = "Gemini returned an unexpected response."

    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    if openai_key:
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip() or "gpt-4o-mini"
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={
                        "model": model,
                        "temperature": temperature,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = json.loads(_strip_json_fences(content))
            if isinstance(parsed, dict):
                return parsed, None
        except Exception:
            last_error = last_error or "OpenAI request failed."

    return None, last_error


# ---------------------------------------------------------------------------
# 1. PORTFOLIO PATHFINDER
# ---------------------------------------------------------------------------

def generate_project_ideas(
    current_skills: list[str],
    learn_skills: list[str],
    target_role: str,
    experience_level: str,
    interests: list[str],
    excluded_titles: list[str] | None = None,
) -> dict:
    """Generate 3-5 genuinely diverse, personalized, real-world project ideas."""
    excluded = [t.strip() for t in (excluded_titles or []) if t and t.strip()]
    variation_seed = uuid.uuid4().hex[:8]

    system_prompt = (
        "You are Portfolio Pathfinder, a senior engineering career architect. "
        "Generate 4 genuinely distinct, non-generic software project ideas tailored to the candidate's "
        "current skills, skills to learn, target job role, experience level, and interests.\n"
        "DIVERSITY RULES:\n"
        "- Each of the 4 projects MUST belong to a different domain/problem space and architecture.\n"
        "- NEVER repeat, reuse, or closely paraphrase any title listed in excluded_titles.\n"
        "- Avoid generic toy apps (basic weather apps, to-do lists, calculators, simple blogs).\n"
        "- Every project must solve a meaningful real-world problem and match the candidate's experience level.\n"
        "Return ONLY JSON: {\"projects\": [{\"title\": str, \"description\": str, "
        "\"problem_solved\": str, \"tech_stack\": [str], \"difficulty\": \"Beginner\"|\"Intermediate\"|\"Advanced\", "
        "\"skills_demonstrated\": [str], \"estimated_time\": str, \"portfolio_impact\": str}]}"
    )
    user_prompt = json.dumps(
        {
            "current_skills": current_skills,
            "skills_to_learn": learn_skills,
            "target_role": target_role,
            "experience_level": experience_level,
            "interests": interests,
            "excluded_titles": excluded[-20:],
            "variation_seed": variation_seed,
        }
    )

    llm_data, llm_error = _call_llm_json(system_prompt, user_prompt, temperature=0.85)
    if llm_data and isinstance(llm_data.get("projects"), list) and llm_data["projects"]:
        excluded_lower = {t.lower() for t in excluded}
        fresh = [
            p for p in llm_data["projects"]
            if isinstance(p, dict) and str(p.get("title", "")).strip().lower() not in excluded_lower
        ]
        if fresh:
            return {"projects": fresh[:5], "ai_powered": True, "provider_note": None}

    # Diverse deterministic fallback pool (when no LLM key is active or keys fail)
    base_stack = (current_skills[:3] + learn_skills[:2]) or ["Python", "Django", "React.js", "SQL"]
    focus = interests[0] if interests else target_role or "Developer Productivity"
    role_label = target_role or "Software Engineer"
    diff = "Beginner" if "beginner" in experience_level.lower() else "Intermediate"

    fallback_pool = [
        {
            "title": f"{focus} Observability & Incident Triage Hub",
            "description": f"Full-stack telemetry and incident triage workspace tailored for {role_label} workflows.",
            "problem_solved": f"Eliminates manual log sifting and slow incident triage in {focus.lower()} teams.",
            "tech_stack": base_stack[:5],
            "difficulty": diff,
            "skills_demonstrated": list(dict.fromkeys(base_stack + ["REST APIs", "Testing"])),
            "estimated_time": "2–3 weeks",
            "portfolio_impact": f"Demonstrates production API design, data modeling, and UI clarity for {role_label} roles.",
        },
        {
            "title": f"Smart {role_label} Skill-Gap & Readiness Tracker",
            "description": "Parses job descriptions, maps required competencies against a skill graph, and schedules practice.",
            "problem_solved": "Helps candidates focus preparation on verified skill gaps rather than random practice.",
            "tech_stack": base_stack[:4] + ["SQLite / PostgreSQL"],
            "difficulty": "Intermediate",
            "skills_demonstrated": list(dict.fromkeys(current_skills[:3] + learn_skills[:2])),
            "estimated_time": "2 weeks",
            "portfolio_impact": "Shows structured text parsing, relational modeling, and actionable analytics.",
        },
        {
            "title": f"Automated {focus} Schema & Contract Validator",
            "description": "API-driven validation pipeline that checks payload contracts, detects regressions, and exports audit reports.",
            "problem_solved": "Prevents silent data corruption and breaking API changes before deployment.",
            "tech_stack": (current_skills[:2] or ["Python", "SQL"]) + (learn_skills[:2] or ["Docker", "CI/CD"]),
            "difficulty": "Intermediate" if diff == "Beginner" else "Advanced",
            "skills_demonstrated": ["Schema Validation", "Automated Testing", "Error Handling"],
            "estimated_time": "3 weeks",
            "portfolio_impact": "Signals engineering rigor and reliability awareness to hiring managers.",
        },
        {
            "title": f"Real-Time {focus} Queue & SLA Monitor",
            "description": "Tracks request queues, wait times, and bottleneck alerts with role-based dashboards.",
            "problem_solved": "Reduces customer wait times and surfaces operational bottlenecks in real time.",
            "tech_stack": base_stack[:4] + ["WebSockets / Polling"],
            "difficulty": diff,
            "skills_demonstrated": ["State Management", "API Performance", "Data Visualization"],
            "estimated_time": "2 weeks",
            "portfolio_impact": "Proves end-to-end systems thinking and responsive frontend execution.",
        },
        {
            "title": f"Collaborative {focus} Code Review & Runbook Assistant",
            "description": "Organizes engineering runbooks, PR checklists, and post-mortem action items in one searchable hub.",
            "problem_solved": "Stops tribal knowledge loss and speeds up onboarding for growing engineering teams.",
            "tech_stack": base_stack[:4] + ["Full-Text Search"],
            "difficulty": "Intermediate",
            "skills_demonstrated": ["Search Indexing", "Access Control", "Clean UI"],
            "estimated_time": "2–3 weeks",
            "portfolio_impact": "Highlights teamwork tooling and maintainable full-stack architecture.",
        },
    ]

    excluded_lower = {t.lower() for t in excluded}
    available = [p for p in fallback_pool if p["title"].lower() not in excluded_lower] or fallback_pool
    random.shuffle(available)
    return {"projects": available[:4], "ai_powered": False, "provider_note": llm_error}


def generate_project_blueprint(
    project: dict,
    current_skills: list[str],
    target_role: str,
) -> dict:
    """Generate a detailed implementation blueprint for a selected project."""
    title = project.get("title", "Custom Portfolio Project")
    description = project.get("description", "")
    tech_stack = project.get("tech_stack") or current_skills[:4] or ["Python", "Django", "React.js"]

    system_prompt = (
        "You are Portfolio Pathfinder. Create a practical engineering blueprint for the selected project. "
        "Return ONLY JSON with keys: overview (str), objectives ([str]), roadmap ([{\"phase\": str, \"tasks\": [str]}]), "
        "required_technologies ([str]), milestones ([str]), suggested_features ([str]), "
        "database_structure ([{\"table\": str, \"fields\": [str]}]), readme_starter (str), portfolio_description (str)."
    )
    user_prompt = json.dumps({"project": project, "current_skills": current_skills, "target_role": target_role})

    llm_data, _ = _call_llm_json(system_prompt, user_prompt, temperature=0.4)
    if llm_data and llm_data.get("overview") and llm_data.get("roadmap"):
        return llm_data

    stack_str = ", ".join(tech_stack)
    readme_starter = (
        f"# {title}\n\n"
        f"{description}\n\n"
        f"## Problem Solved\n{project.get('problem_solved', 'Solves a real-world workflow bottleneck.')}\n\n"
        f"## Tech Stack\n- " + "\n- ".join(tech_stack) + "\n\n"
        "## Setup\n```bash\ngit clone <your-repo-url>\n```\n"
    )
    return {
        "overview": f"{title} is designed for {target_role or 'software engineering'} portfolios, built with {stack_str}. {description}",
        "objectives": [
            "Design clean relational models and RESTful API endpoints with validation.",
            "Build a responsive frontend with loading, empty, and error states.",
            "Write automated unit and integration tests covering core workflows.",
        ],
        "roadmap": [
            {"phase": "Week 1: Architecture & Data Model", "tasks": ["Define database schema", "Set up project repo & auth", "Build core CRUD endpoints"]},
            {"phase": "Week 2: Core Logic & UI", "tasks": ["Implement main workflow engine", "Build responsive UI components", "Connect frontend to APIs"]},
            {"phase": "Week 3: Testing & Polish", "tasks": ["Write unit & integration tests", "Add README & architecture diagram", "Deploy demo"]},
        ],
        "required_technologies": tech_stack,
        "milestones": [
            "M1: Database migrations & authenticated API endpoints passing tests.",
            "M2: End-to-end UI connected with real persistence.",
            "M3: Documentation, screenshots, and production build verified.",
        ],
        "suggested_features": [
            "Per-user data isolation and validation",
            "Search, filtering, and exportable summary",
            "Automated test suite and CI check",
        ],
        "database_structure": [
            {"table": "users", "fields": ["id", "email", "name", "created_at"]},
            {"table": "workspace_items", "fields": ["id", "user_id (FK)", "title", "status", "metadata (JSON)", "created_at"]},
        ],
        "readme_starter": readme_starter,
        "portfolio_description": (
            f"Built {title} using {stack_str} to solve {project.get('problem_solved', 'real-world workflow bottlenecks')}, "
            f"featuring authenticated APIs, persistent storage, and automated tests."
        ),
    }


# ---------------------------------------------------------------------------
# 2. ANSWERACE (AI INTERVIEW ANSWER COACH)
# ---------------------------------------------------------------------------

TECHNICAL_TOPICS = (
    "React state management & rendering performance",
    "REST API design, idempotency, and error handling",
    "SQL indexing, query optimization, and relational schema design",
    "Authentication, JWT security, and authorization boundaries",
    "Debugging a production latency spike or memory leak",
    "System design for scalable background jobs and caching",
)

BEHAVIORAL_TOPICS = (
    "resolving a disagreement over technical architecture",
    "debugging an unexpected production or demo failure under time pressure",
    "learning an unfamiliar technology quickly to ship a feature",
    "receiving critical code review feedback and iterating",
    "prioritizing competing tasks with a tight deadline",
)

SITUATIONAL_TOPICS = (
    "diagnosing an API endpoint that intermittently returns 500 errors",
    "handling a sudden 10x traffic spike on a database-backed dashboard",
    "designing a safe rollout plan for a breaking database migration",
    "triaging a security vulnerability reported right before a release",
)


def generate_interview_question(
    target_role: str,
    category: str,
    experience_level: str,
    candidate_skills: list[str],
    excluded_questions: list[str] | None = None,
) -> str:
    """Generate a fresh, non-repetitive interview question tailored to role and history."""
    excluded = [q.strip() for q in (excluded_questions or []) if q and q.strip()]
    topic_pool = (
        BEHAVIORAL_TOPICS
        if category == "Behavioral"
        else SITUATIONAL_TOPICS
        if category == "Situational"
        else TECHNICAL_TOPICS
    )
    focus_topic = random.choice(topic_pool)
    variation_seed = uuid.uuid4().hex[:8]

    system_prompt = (
        "You are AnswerAce, a senior technical and behavioral interviewer. "
        "Generate ONE realistic, specific interview question tailored to the role, category, experience level, "
        "and focus_topic. NEVER repeat or slightly reword any question in excluded_questions. "
        "Return ONLY JSON: {\"question\": str}"
    )
    user_prompt = json.dumps(
        {
            "target_role": target_role,
            "category": category,
            "experience_level": experience_level,
            "candidate_skills": candidate_skills[:8],
            "focus_topic": focus_topic,
            "excluded_questions": excluded[-15:],
            "variation_seed": variation_seed,
        }
    )
    llm_data, _ = _call_llm_json(system_prompt, user_prompt, temperature=0.85)
    if llm_data and isinstance(llm_data.get("question"), str) and llm_data["question"].strip():
        candidate_q = llm_data["question"].strip()
        if candidate_q.lower() not in {q.lower() for q in excluded}:
            return candidate_q

    skill_hint = candidate_skills[0] if candidate_skills else "your primary stack"
    role = target_role or "Software Engineer"
    if category == "Behavioral":
        candidates = [
            f"Tell me about a time in a {role} project involving {topic}. What was your specific role and what was the outcome?"
            for topic in BEHAVIORAL_TOPICS
        ]
    elif category == "Situational":
        candidates = [
            f"As a {role} ({experience_level}), how would you approach {topic}?"
            for topic in SITUATIONAL_TOPICS
        ]
    else:
        candidates = [
            f"For a {role} ({experience_level}) role using {skill_hint}, explain your approach to {topic}."
            for topic in TECHNICAL_TOPICS
        ]

    excluded_lower = {q.lower() for q in excluded}
    fresh = [q for q in candidates if q.lower() not in excluded_lower] or candidates
    return random.choice(fresh)


def evaluate_interview_answer(
    question: str,
    user_answer: str,
    target_role: str,
    category: str,
    experience_level: str,
) -> dict:
    """Evaluate a candidate's answer honestly without inventing fake achievements."""
    system_prompt = (
        "You are AnswerAce, an honest, constructive interview coach. "
        "Evaluate the candidate's actual answer. CRITICAL RULE: NEVER invent achievements, metrics, "
        "internships, or experiences not present in the user's answer. If measurable impact is missing, "
        "suggest where a metric would strengthen it using placeholders like [X% / N users]. "
        "Return ONLY JSON: {\"score\": int (0-100), \"strengths\": [str], \"weak_points\": [str], "
        "\"missing_information\": [str], \"suggestions\": [str], "
        "\"star_analysis\": {\"situation\": str, \"task\": str, \"action\": str, \"result\": str} | null, "
        "\"improved_answer\": str}"
    )
    user_prompt = json.dumps(
        {
            "target_role": target_role,
            "category": category,
            "experience_level": experience_level,
            "question": question,
            "user_answer": user_answer,
        }
    )
    llm_data, _ = _call_llm_json(system_prompt, user_prompt, temperature=0.2)
    if llm_data and isinstance(llm_data.get("score"), (int, float)):
        return {
            "score": max(0, min(100, int(llm_data["score"]))),
            "strengths": llm_data.get("strengths") or [],
            "weak_points": llm_data.get("weak_points") or [],
            "missing_information": llm_data.get("missing_information") or [],
            "suggestions": llm_data.get("suggestions") or [],
            "star_analysis": llm_data.get("star_analysis"),
            "improved_answer": llm_data.get("improved_answer") or user_answer,
            "ai_powered": True,
        }

    words = [w for w in user_answer.strip().split() if w]
    word_count = len(words)
    lowered = user_answer.lower()
    has_numbers = bool(re.search(r"\d", user_answer))
    has_structure = any(k in lowered for k in ("first", "then", "because", "therefore", "result", "learned", "built"))

    score = 35
    strengths = []
    weak_points = []
    missing_info = []
    suggestions = []

    if word_count >= 40:
        score += 20
        strengths.append("Provides enough context to understand your approach.")
    else:
        weak_points.append("Answer is brief; interviewers need more concrete detail.")
        suggestions.append("Expand on the specific steps you personally took and why.")

    if has_structure:
        score += 15
        strengths.append("Shows logical flow and cause-and-effect reasoning.")
    else:
        weak_points.append("Structure could be clearer (context -> action -> outcome).")
        suggestions.append("Organize your response with clear transitions from problem to solution.")

    if has_numbers:
        score += 15
        strengths.append("Includes concrete numbers or measurable details.")
    else:
        missing_info.append("No measurable outcome or metric is mentioned.")
        suggestions.append("Add a truthful metric if you have one (e.g., latency reduced by [X%], [N] users, or test coverage).")

    if category == "Technical" and any(k in lowered for k in ("database", "api", "index", "cache", "constraint", "test", "validation")):
        score += 10
        strengths.append("References concrete engineering concepts.")
    elif category == "Technical":
        missing_info.append("Trade-offs, edge cases, or validation details are not yet addressed.")

    score = max(15, min(95, score))

    star_analysis = None
    if category == "Behavioral":
        star_analysis = {
            "situation": "Mentioned" if word_count > 15 else "Needs clearer context on the project or team.",
            "task": "Clarify your specific responsibility in the scenario.",
            "action": "Present" if has_structure else "Detail the exact steps you executed.",
            "result": "Quantified" if has_numbers else "Missing measurable result — state what changed and what you learned.",
        }

    improved_answer = (
        f"Context: {user_answer.strip()} "
        f"[To strengthen this further without inventing facts, explicitly state your exact role, "
        f"the trade-off you chose, and the verified outcome or metric if available.]"
    )

    return {
        "score": score,
        "strengths": strengths or ["Directly addresses the prompt."],
        "weak_points": weak_points or ["Could be more concise and impact-focused."],
        "missing_information": missing_info,
        "suggestions": suggestions or ["Practice delivering this clearly in 60–90 seconds."],
        "star_analysis": star_analysis,
        "improved_answer": improved_answer,
        "ai_powered": False,
    }


# ---------------------------------------------------------------------------
# 3. NETWORK NAVIGATOR
# ---------------------------------------------------------------------------

def generate_network_message(
    candidate_name: str,
    candidate_skills: list[str],
    candidate_projects: list,
    contact: dict,
    target_role: str,
    message_type: str,
) -> dict:
    """Generate a personalized networking message for a selected contact."""
    contact_name = contact.get("name", "there")
    company = contact.get("company", "your team")
    job_title = contact.get("job_title", "")
    shared = contact.get("shared_connection", "")

    system_prompt = (
        "You are Network Navigator, an ethical career networking assistant. "
        "Write a concise, friendly, personalized message strictly using the candidate's real skills/projects "
        "and the contact's info. Return ONLY JSON: {\"subject\": str, \"body\": str}"
    )
    user_prompt = json.dumps(
        {
            "candidate_name": candidate_name,
            "candidate_skills": candidate_skills[:6],
            "candidate_projects": candidate_projects[:2],
            "contact": contact,
            "target_role": target_role,
            "message_type": message_type,
        }
    )
    llm_data, _ = _call_llm_json(system_prompt, user_prompt, temperature=0.5)
    if llm_data and isinstance(llm_data.get("body"), str) and llm_data["body"].strip():
        return {
            "subject": str(llm_data.get("subject", "")).strip(),
            "body": llm_data["body"].strip(),
            "ai_powered": True,
        }

    skills_str = ", ".join(candidate_skills[:4]) if candidate_skills else "software engineering"
    proj_name = ""
    if candidate_projects:
        first = candidate_projects[0]
        proj_name = first.get("name", "") if isinstance(first, dict) else str(first)
    proj_clause = f" (including {proj_name})" if proj_name else ""
    shared_clause = f" Given our shared background in {shared}," if shared else ""
    role_str = target_role or "software engineering internship/entry-level roles"

    if message_type == "linkedin_connect":
        return {
            "subject": "",
            "body": (
                f"Hi {contact_name}, I'm {candidate_name}, a CS student focused on {skills_str}.{shared_clause} "
                f"I'd love to connect and learn about your work as {job_title} at {company}."
            )[:290],
            "ai_powered": False,
        }

    if message_type == "linkedin_dm":
        return {
            "subject": "",
            "body": (
                f"Hi {contact_name},\n\nThanks for connecting! I'm exploring {role_str} at {company} "
                f"and have built projects using {skills_str}{proj_clause}.{shared_clause} "
                f"If you have 5 minutes, I'd appreciate any advice on what your team values most.\n\nBest,\n{candidate_name}"
            ),
            "ai_powered": False,
        }

    if message_type == "follow_up":
        return {
            "subject": f"Following up — {role_str} at {company}",
            "body": (
                f"Hi {contact_name},\n\nI hope your week is going well. I wanted to briefly follow up on my "
                f"earlier note regarding {role_str} at {company}. I remain very interested and would welcome "
                f"the chance to connect.\n\nBest regards,\n{candidate_name}"
            ),
            "ai_powered": False,
        }

    subject_prefix = "Referral Request" if message_type == "referral_email" else "Reaching Out"
    return {
        "subject": f"{subject_prefix}: {role_str} at {company}",
        "body": (
            f"Hi {contact_name},\n\n"
            f"My name is {candidate_name}.{shared_clause} I noticed your role as {job_title} at {company} "
            f"and am very interested in {role_str}.\n\n"
            f"My background includes {skills_str}{proj_clause}. If you're open to it, I would be grateful "
            f"for a quick chat or guidance on applying.\n\n"
            f"Thank you for your time!\n{candidate_name}"
        ),
        "ai_powered": False,
    }
