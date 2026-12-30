"""AI service layer for Portfolio Pathfinder, AnswerAce, and Network Navigator.

Uses OPENAI_API_KEY or GEMINI_API_KEY via httpx when configured, with honest,
deterministic fallback logic when no LLM key is present.
"""

import json
import os
import re

import httpx


def _strip_json_fences(raw: str) -> str:
    cleaned = raw.strip()
    match = re.search(r"```(?:json)?\s*(\{.*\}|\[.*\])\s*```", cleaned, re.DOTALL)
    if match:
        return match.group(1)
    return cleaned


def _call_llm_json(system_prompt: str, user_prompt: str) -> dict | None:
    """Call OpenAI (preferred) or Gemini synchronously and return parsed JSON, or None."""
    openai_key = os.getenv("OPENAI_API_KEY", "").strip()
    gemini_key = os.getenv("GEMINI_API_KEY", "").strip()

    if openai_key:
        model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {openai_key}"},
                    json={
                        "model": model,
                        "temperature": 0.3,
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
                    return parsed
        except Exception:
            pass

    if gemini_key:
        model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        try:
            with httpx.Client(timeout=25.0) as client:
                resp = client.post(
                    url,
                    headers={"x-goog-api-key": gemini_key},
                    json={
                        "contents": [
                            {"parts": [{"text": f"{system_prompt}\n\n{user_prompt}"}]}
                        ],
                        "generationConfig": {
                            "temperature": 0.3,
                            "responseMimeType": "application/json",
                        },
                    },
                )
                resp.raise_for_status()
                content = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
                parsed = json.loads(_strip_json_fences(content))
                if isinstance(parsed, dict):
                    return parsed
        except Exception:
            pass

    return None


# ---------------------------------------------------------------------------
# 1. PORTFOLIO PATHFINDER
# ---------------------------------------------------------------------------

def generate_project_ideas(
    current_skills: list[str],
    learn_skills: list[str],
    target_role: str,
    experience_level: str,
    interests: list[str],
) -> dict:
    """Generate 3-5 personalized, real-world project ideas."""
    system_prompt = (
        "You are Portfolio Pathfinder, a senior engineering career architect. "
        "Generate 4 realistic, non-generic software project ideas tailored to the candidate's "
        "actual current skills, skills to learn, target role, and interests. "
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
        }
    )

    llm_data = _call_llm_json(system_prompt, user_prompt)
    if llm_data and isinstance(llm_data.get("projects"), list) and llm_data["projects"]:
        return {"projects": llm_data["projects"][:5], "ai_powered": True}

    # Deterministic, tailored fallback
    base_stack = (current_skills[:3] + learn_skills[:2]) or ["Python", "Django", "React.js", "SQL"]
    focus = interests[0] if interests else target_role or "Developer Productivity"
    role_label = target_role or "Software Engineer"
    diff = "Beginner" if "entry" in experience_level.lower() or "beginner" in experience_level.lower() else "Intermediate"

    projects = [
        {
            "title": f"{focus} Observability & Triage Hub",
            "description": (
                f"A full-stack dashboard tailored for {role_label} workflows that ingests logs, "
                f"categorizes incidents, and tracks SLA resolution."
            ),
            "problem_solved": f"Eliminates manual log sifting and slow incident triage in {focus.lower()} teams.",
            "tech_stack": base_stack[:5],
            "difficulty": diff,
            "skills_demonstrated": list(dict.fromkeys(base_stack + ["REST APIs", "Testing"])),
            "estimated_time": "2–3 weeks",
            "portfolio_impact": f"Demonstrates production API design, data modeling, and UI clarity for {role_label} roles.",
        },
        {
            "title": f"Smart {role_label} Interview & Skill Gap Tracker",
            "description": (
                "Parses job descriptions, maps required competencies against a user's skill graph, "
                "and schedules spaced-repetition practice."
            ),
            "problem_solved": "Helps candidates focus preparation on verified skill gaps rather than random practice.",
            "tech_stack": base_stack[:4] + ["PostgreSQL / SQLite"],
            "difficulty": "Intermediate",
            "skills_demonstrated": list(dict.fromkeys(current_skills[:3] + learn_skills[:2])),
            "estimated_time": "2 weeks",
            "portfolio_impact": "Shows structured text parsing, relational modeling, and actionable analytics.",
        },
        {
            "title": f"Automated {focus} Workflow Validator",
            "description": (
                "A rule-based and API-driven validation pipeline that checks data quality, "
                "enforces schema contracts, and exports audit reports."
            ),
            "problem_solved": "Prevents silent data corruption and broken integrations before deployment.",
            "tech_stack": (current_skills[:2] or ["Python", "SQL"]) + (learn_skills[:2] or ["Docker", "CI/CD"]),
            "difficulty": "Intermediate" if diff == "Beginner" else "Advanced",
            "skills_demonstrated": ["Schema Validation", "Automated Testing", "Error Handling"],
            "estimated_time": "3 weeks",
            "portfolio_impact": "Signals engineering rigor and reliability awareness to hiring managers.",
        },
    ]
    return {"projects": projects, "ai_powered": False}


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

    llm_data = _call_llm_json(system_prompt, user_prompt)
    if llm_data and llm_data.get("overview") and llm_data.get("roadmap"):
        return llm_data

    stack_str = ", ".join(tech_stack)
    readme_starter = (
        f"# {title}\n\n"
        f"{description}\n\n"
        f"## Problem Solved\n{project.get('problem_solved', 'Solves a real-world workflow bottleneck.')}\n\n"
        f"## Tech Stack\n- " + "\n- ".join(tech_stack) + "\n\n"
        "## Setup\n```bash\n# Clone and install dependencies\ngit clone <your-repo-url>\n```\n"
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
            "Role-based or per-user data isolation",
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

def generate_interview_question(
    target_role: str,
    category: str,
    experience_level: str,
    candidate_skills: list[str],
) -> str:
    """Generate a targeted interview question."""
    system_prompt = (
        "You are AnswerAce, a senior technical and behavioral interviewer. "
        "Generate one realistic, focused interview question tailored to the role, category, and level. "
        "Return ONLY JSON: {\"question\": str}"
    )
    user_prompt = json.dumps(
        {
            "target_role": target_role,
            "category": category,
            "experience_level": experience_level,
            "candidate_skills": candidate_skills[:8],
        }
    )
    llm_data = _call_llm_json(system_prompt, user_prompt)
    if llm_data and isinstance(llm_data.get("question"), str) and llm_data["question"].strip():
        return llm_data["question"].strip()

    skill_hint = candidate_skills[0] if candidate_skills else "your primary tech stack"
    if category == "Behavioral":
        return (
            f"Tell me about a time you faced a difficult bug or tight deadline while working on a "
            f"{target_role or 'software'} project. How did you diagnose it and what was the outcome?"
        )
    if category == "Situational":
        return (
            f"Imagine you are joining as a {target_role or 'Software Engineer'} ({experience_level}) and "
            f"discover a critical API endpoint is slowing down under load. How would you investigate and prioritize fixes?"
        )
    return (
        f"For a {target_role or 'Software Engineer'} ({experience_level}) role using {skill_hint}, "
        f"how would you design and validate an API endpoint to prevent duplicate writes and handle failures gracefully?"
    )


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
    llm_data = _call_llm_json(system_prompt, user_prompt)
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

    # Deterministic, truthful rubric evaluation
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
    llm_data = _call_llm_json(system_prompt, user_prompt)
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
