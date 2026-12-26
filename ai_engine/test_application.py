import asyncio
import unittest

import httpx

from ai_engine.agents.application_agent import run_application
from ai_engine.schemas.application import ApplicantFacts, ApplicationInput
from ai_engine.services.application.form import collect_facts
from ai_engine.services.application.platforms import detect_job_link

GREENHOUSE_API = "https://boards-api.greenhouse.io/v1/boards"
FACTS = ApplicantFacts(
    name="Alex Kumar Student",
    email="alex@example.com",
    phone="+91 98765 43210",
    linkedin_url="https://linkedin.com/in/alex",
)


def question(label, name, kind, required=True, options=()):
    values = [{"label": option, "value": index} for index, option in enumerate(options)]
    return {"label": label, "required": required, "fields": [{"name": name, "type": kind, "values": values}]}


GREENHOUSE_JOB = {
    "title": "Backend Intern",
    "questions": [
        question("First Name", "first_name", "input_text"),
        question("Last Name", "last_name", "input_text"),
        question("Email", "email", "input_text"),
        question("Phone", "phone", "input_text"),
        {
            "label": "Resume/CV",
            "required": True,
            "fields": [
                {"name": "resume", "type": "input_file", "values": []},
                {"name": "resume_text", "type": "textarea", "values": []},
            ],
        },
        question("LinkedIn  Profile", "question_1", "input_text", required=False),
        question("Will you need visa sponsorship?", "question_2", "multi_value_single_select", options=["Yes", "No"]),
        question("Country", "question_3", "multi_value_single_select", options=[f"Country {n}" for n in range(200)]),
        question("Why Acme?", "question_4", "textarea", required=False),
        question("Tracking", "question_5", "input_hidden"),
    ],
    "compliance": [{"type": "eeoc"}],
}


class ApplicationAgentTests(unittest.TestCase):
    def run_agent(self, url, response):
        self.requested: list[str] = []

        def handler(request: httpx.Request) -> httpx.Response:
            self.requested.append(str(request.url))
            if isinstance(response, Exception):
                raise response
            return response

        return asyncio.run(
            run_application(
                ApplicationInput(application_url=url, applicant=FACTS),
                transport=httpx.MockTransport(handler),
            )
        )

    def test_fills_known_facts_and_leaves_decisions_to_the_user(self):
        result = self.run_agent(
            "https://job-boards.greenhouse.io/acme/jobs/42", httpx.Response(200, json=GREENHOUSE_JOB)
        )

        self.assertEqual(self.requested, [f"{GREENHOUSE_API}/acme/jobs/42?questions=true"])
        self.assertEqual((result.job_open, result.job_title), (True, "Backend Intern"))
        fields = {field.label: field for field in result.form_fields}
        self.assertNotIn("Tracking", fields)
        self.assertEqual(
            {label: field.value for label, field in fields.items() if field.status == "filled"},
            {
                "First Name": "Alex",
                "Last Name": "Kumar Student",
                "Email": "alex@example.com",
                "Phone": "+91 98765 43210",
                "LinkedIn Profile": "https://linkedin.com/in/alex",
            },
        )
        self.assertEqual(fields["Resume/CV"].status, "attach")
        self.assertEqual(fields["Will you need visa sponsorship?"].status, "needs_answer")
        self.assertEqual(fields["Will you need visa sponsorship?"].options, ["Yes", "No"])
        self.assertEqual(fields["Country"].options, [])
        self.assertIn("equal-opportunity", result.notes[0])

    def test_says_when_a_job_is_closed_but_not_when_the_board_was_a_guess(self):
        cases = {
            "https://boards.greenhouse.io/acme/jobs/42": False,
            "https://jobs.lever.co/acme/abc-123": False,
            "https://careers.acme.com/open?gh_jid=42": None,
        }
        for url, job_open in cases.items():
            with self.subTest(url):
                result = self.run_agent(url, httpx.Response(404))
                self.assertEqual(result.job_open, job_open)
                self.assertEqual(result.form_fields, [])
                self.assertEqual(len(result.notes), 1)

    def test_lever_links_go_straight_to_the_application_page(self):
        apply_url = "https://jobs.lever.co/acme/abc-123/apply"
        result = self.run_agent(
            "https://jobs.lever.co/acme/abc-123",
            httpx.Response(200, json={"text": "Backend Intern", "applyUrl": apply_url}),
        )
        self.assertEqual(self.requested, ["https://api.lever.co/v0/postings/acme/abc-123"])
        self.assertEqual((result.application_url, result.job_title), (apply_url, "Backend Intern"))

    def test_an_unreadable_form_still_returns_a_result(self):
        for response in (
            httpx.ConnectTimeout("slow"),
            httpx.Response(500),
            httpx.Response(200, text="<html>"),
            httpx.Response(200, json={"title": "No questions key"}),
        ):
            with self.subTest(response=repr(response)):
                result = self.run_agent("https://boards.greenhouse.io/acme/jobs/42", response)
                self.assertEqual((result.status, result.form_fields), ("partial_success", []))
                self.assertIn("could not be read", result.notes[0])

    def test_other_sites_are_never_contacted(self):
        for url in ("https://www.linkedin.com/jobs/view/1", "https://acme.example.com/apply"):
            with self.subTest(url):
                result = self.run_agent(url, httpx.Response(200, json={}))
                self.assertEqual(self.requested, [])
                self.assertEqual(result.status, "success")


class DetectJobLinkTests(unittest.TestCase):
    def test_finds_the_platform_and_public_api_address(self):
        cases = {
            "https://job-boards.greenhouse.io/gitlab/jobs/8976511002": ("greenhouse", f"{GREENHOUSE_API}/gitlab/jobs/8976511002?questions=true"),
            "https://boards.greenhouse.io/embed/job_app?for=figma&token=62": ("greenhouse", f"{GREENHOUSE_API}/figma/jobs/62?questions=true"),
            "https://stripe.com/jobs/search?gh_jid=8186442": ("greenhouse", f"{GREENHOUSE_API}/stripe/jobs/8186442?questions=true"),
            "https://www.databricks.com/careers/job?gh_jid=89": ("greenhouse", f"{GREENHOUSE_API}/databricks/jobs/89?questions=true"),
            "https://jobs.eu.lever.co/acme/abc-123/apply": ("lever", "https://api.eu.lever.co/v0/postings/acme/abc-123"),
            "https://boards.greenhouse.io/acme": ("greenhouse", ""),
            "https://jobs.lever.co/acme": ("lever", ""),
            "https://in.linkedin.com/jobs/view/1": ("linkedin", ""),
            "https://acme.wd5.myworkdayjobs.com/careers/job/1": ("workday", ""),
            "https://notlinkedin.com/jobs/1": ("external", ""),
            "https://stripe.com/jobs?gh_jid=../../secrets": ("greenhouse", ""),
            "http://localhost/?gh_jid=1": ("external", ""),
        }
        for url, expected in cases.items():
            with self.subTest(url):
                link = detect_job_link(url)
                self.assertEqual((link.platform, link.api_url), expected)


class CollectFactsTests(unittest.TestCase):
    def test_reads_contact_details_from_the_resume(self):
        facts = collect_facts(
            {"name": "Alex Student", "email": "alex@example.com"},
            "Alex Student\nB.Tech 2021 - 2025\n(+91) 98765-43210 | www.linkedin.com/in/alex-1\n"
            "Contributor: github.com/django/django\ngithub.com/alexstudent",
        )
        self.assertEqual(facts.phone, "(+91) 98765-43210")
        self.assertEqual(facts.linkedin_url, "https://linkedin.com/in/alex-1")
        self.assertEqual(facts.github_url, "https://github.com/alexstudent")

    def test_leaves_missing_details_blank(self):
        facts = collect_facts({"name": "Alex"}, "Alex\nIntern 2021 - 2025\n2023-05-01 to 2024-05-01")
        self.assertEqual((facts.phone, facts.linkedin_url, facts.github_url), ("", "", ""))


if __name__ == "__main__":
    unittest.main()
