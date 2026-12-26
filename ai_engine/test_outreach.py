import asyncio
import json
import unittest

import httpx

from ai_engine.agents.outreach_agent import OutreachAgent, outreach_node, run_outreach
from ai_engine.schemas.discovery import CandidateProfile
from ai_engine.schemas.outreach import OutreachInput
from ai_engine.services.outreach.contacts import HunterContactFinder
from ai_engine.services.outreach.writer import GeminiEmailWriter
from ai_engine.services.research.cache import ResearchCache
from ai_engine.testing import without_provider_keys

REQUEST = OutreachInput(
    candidate_profile=CandidateProfile(
        name="Alex Student",
        skills=["HTML", "Python", "Django"],
        projects=["Recipe Blog - A static HTML site.", "Queue App - Clinic bookings built with Django."],
    ),
    company_name="Acme AI",
    company_website="https://about.acme.example",
    company_summary="Acme AI | Home — Acme builds scheduling tools for hospitals. It was founded in 2020.",
    job_title="Backend Intern",
    target_skills=["django", "full-time"],
)
GOOD_BODY = (
    "Hi Acme AI Team,\n\nYour scheduling tools for hospitals caught my attention. I built Queue App "
    "with Django, and the rest of my work is in Python.\n\nCould we talk briefly?\n\n"
    "Best regards,\nAlex Student"
)


class OutreachTestCase(unittest.TestCase):
    def setUp(self):
        ResearchCache.clear_memory()
        keys = without_provider_keys()
        keys.start()
        self.addCleanup(keys.stop)
        self.requests: list[httpx.Request] = []

    def run_with(self, handler, request=REQUEST, gemini_key="", hunter_key=""):
        def record(http_request: httpx.Request) -> httpx.Response:
            self.requests.append(http_request)
            return handler(http_request)

        return asyncio.run(
            run_outreach(
                request,
                writer=GeminiEmailWriter(api_key=gemini_key),
                contact_finder=HunterContactFinder(api_key=hunter_key),
                transport=httpx.MockTransport(record),
            )
        )


class TemplateTests(OutreachTestCase):
    def test_mentions_the_skill_project_and_company_fact_that_fit_the_role(self):
        result = self.run_with(lambda request: httpx.Response(500))

        self.assertEqual(self.requests, [])
        self.assertEqual(result.meta.generation_method, "template")
        self.assertEqual(result.subject, "Interest in Backend Intern at Acme AI")
        self.assertEqual(result.highlighted_skills, ["Django", "HTML", "Python"])
        self.assertIn("regarding the Backend Intern role at Acme AI", result.body)
        self.assertIn("(Acme builds scheduling tools for hospitals)", result.body)
        self.assertIn("I built Queue App (Clinic bookings built with Django)", result.body)
        self.assertTrue(result.requires_approval)

    def test_leaves_out_summaries_that_are_not_a_sentence_about_the_company(self):
        for summary in (
            "",
            "Limited public information was retrieved for Acme AI.",
            "[Sample Company Research] Industry: Cloud | Tech Stack: Python, Go.",
        ):
            with self.subTest(summary=summary):
                result = self.run_with(
                    lambda request: httpx.Response(500),
                    REQUEST.model_copy(update={"company_summary": summary}),
                )
                self.assertNotIn("I came across your work", result.body)


class GeminiTests(OutreachTestCase):
    @staticmethod
    def reply(body: str) -> httpx.Response:
        text = json.dumps({"body": body})
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}}]})

    def test_uses_a_draft_that_passes_the_checks(self):
        result = self.run_with(lambda request: self.reply(GOOD_BODY), gemini_key="test-key")

        self.assertEqual(result.body, GOOD_BODY)
        self.assertEqual((result.status, result.meta.generation_method), ("success", "gemini"))
        self.assertEqual(self.requests[0].headers["x-goog-api-key"], "test-key")
        self.assertNotIn("test-key", str(self.requests[0].url))

    def test_falls_back_to_the_template_when_a_draft_cannot_be_trusted(self):
        cases = {
            "placeholder": GOOD_BODY.replace("Could we talk", "[Your phone number] Could we talk"),
            "Kubernetes": GOOD_BODY.replace("in Python", "in Python and Kubernetes"),
            "name": GOOD_BODY.replace("Alex Student", "A candidate"),
        }
        for expected, body in cases.items():
            with self.subTest(expected):
                result = self.run_with(lambda request: self.reply(body), gemini_key="test-key")
                self.assertEqual((result.status, result.meta.generation_method), ("partial_success", "template"))
                self.assertIn(expected, result.meta.errors[0].error)
                self.assertNotEqual(result.body, body)

    def test_falls_back_to_the_template_when_gemini_fails(self):
        for response in (httpx.Response(429), httpx.Response(200, json={"candidates": []})):
            with self.subTest(status=response.status_code):
                result = self.run_with(lambda request: response, gemini_key="test-key")
                self.assertEqual(result.meta.generation_method, "template")
                self.assertIn("Best regards,\nAlex Student", result.body)


class HunterTests(OutreachTestCase):
    EMAILS = [
        {"value": "jobs@acme.example", "first_name": None, "last_name": None, "position": None, "confidence": 60},
        {"value": "sam@acme.example", "first_name": "Sam", "last_name": "Lee", "position": "Recruiter", "confidence": 95},
    ]

    def test_suggests_the_most_likely_contacts_and_pays_for_each_company_once(self):
        def handler(request):
            return httpx.Response(200, json={"data": {"emails": self.EMAILS}})

        first = self.run_with(handler, hunter_key="test-key")
        second = self.run_with(handler, hunter_key="test-key")

        self.assertEqual([item.email for item in first.contacts], ["sam@acme.example", "jobs@acme.example"])
        self.assertEqual((first.contacts[0].name, first.contacts[0].position), ("Sam Lee", "Recruiter"))
        self.assertEqual(second.contacts, first.contacts)
        self.assertEqual(len(self.requests), 1)
        self.assertEqual(dict(self.requests[0].url.params), {"department": "hr", "domain": "acme.example"})
        self.assertEqual(self.requests[0].headers["x-api-key"], "test-key")

    def test_a_failed_lookup_does_not_block_the_draft(self):
        result = self.run_with(lambda request: httpx.Response(401), hunter_key="test-key")

        self.assertEqual((result.status, result.contacts), ("partial_success", []))
        self.assertIn("Contact lookup failed", result.meta.errors[0].error)
        self.assertIn("Hi Acme AI Team,", result.body)


class OutreachInterfaceTests(OutreachTestCase):
    def test_agent_always_asks_for_approval(self):
        result = OutreachAgent().run(
            {"name": "Alex Student", "skills": ["Python"]}, {"name": "Acme AI"}, "Backend Intern"
        )
        self.assertEqual((result["status"], result["requires_approval"]), ("pending_approval", True))
        self.assertEqual(result["generation_method"], "template")

    def test_node_uses_the_research_result(self):
        state = {
            "candidate_profile": REQUEST.candidate_profile.model_dump(),
            "company_name": "Acme AI",
            "company_research": {
                "website": "https://acme.example",
                "overview": "Acme builds scheduling tools for hospitals.",
                "required_skills": ["Django"],
            },
        }
        output = asyncio.run(outreach_node(state))

        self.assertEqual(output["outreach_status"], "success")
        self.assertEqual(output["outreach_draft"]["highlighted_skills"][0], "Django")
        self.assertIn("scheduling tools for hospitals", output["outreach_draft"]["body"])


if __name__ == "__main__":
    unittest.main()
