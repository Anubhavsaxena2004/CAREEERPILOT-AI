import asyncio
import json
import unittest

import httpx
import pymupdf

from ai_engine.agents.profile_agent import ProfileAgent, profile_node, run_profile_extraction
from ai_engine.schemas.profile import ProfileInput
from ai_engine.services.profile.heuristic_parser import heuristic_extract_profile
from ai_engine.services.profile.llm_parser import (
    GeminiProfileExtractor,
    OpenAIProfileExtractor,
)
from ai_engine.services.profile.pdf_extractor import (
    PDFExtractionError,
    extract_text_from_pdf,
)
from ai_engine.testing import without_provider_keys


def build_pdf_bytes(lines: list[str]) -> bytes:
    doc = pymupdf.open()
    page = doc.new_page()
    y = 72
    for line in lines:
        page.insert_text((72, y), line, fontsize=11)
        y += 18
    data = doc.tobytes()
    doc.close()
    return data


SAMPLE_RESUME_LINES = [
    "Hardik Sharma",
    "hardik@example.com | +91 9876543210",
    "Education",
    "BBA in Computer Applications, 2026",
    "Skills",
    "Python, Django, React, PostgreSQL",
    "Projects",
    "DoctorQueue - Clinic appointment scheduling platform",
    "CareerPilot - AI career execution workspace",
    "Experience",
    "Software Engineering Intern at Acme Labs",
]


class ProfileAgentUnitTests(unittest.TestCase):
    def test_pymupdf_extracts_text_and_page_count(self):
        pdf_bytes = build_pdf_bytes(SAMPLE_RESUME_LINES)
        text, page_count = extract_text_from_pdf(pdf_bytes=pdf_bytes)

        self.assertEqual(page_count, 1)
        self.assertIn("Hardik Sharma", text)
        self.assertIn("DoctorQueue", text)

    def test_non_pdf_bytes_are_rejected(self):
        with self.assertRaises(PDFExtractionError):
            extract_text_from_pdf(pdf_bytes=b"not a pdf")

    def test_heuristic_parser_extracts_structured_fields(self):
        extracted = heuristic_extract_profile("\n".join(SAMPLE_RESUME_LINES))

        self.assertEqual(extracted.name, "Hardik Sharma")
        self.assertEqual(extracted.email, "hardik@example.com")
        self.assertIn("9876543210", extracted.phone)
        self.assertIn("Python", extracted.skills)
        self.assertIn("Django", extracted.skills)
        self.assertIn("BBA", extracted.education)
        self.assertEqual(len(extracted.projects), 2)
        self.assertEqual(extracted.experience, ["Software Engineering Intern at Acme Labs"])

    def test_gemini_extractor_parses_structured_json(self):
        def handler(request):
            return httpx.Response(
                200,
                json={
                    "candidates": [
                        {
                            "content": {
                                "parts": [
                                    {
                                        "text": json.dumps(
                                            {
                                                "name": "Hardik Sharma",
                                                "email": "hardik@example.com",
                                                "phone": "+91 9876543210",
                                                "headline": "Full-stack Python & React student",
                                                "location": "India",
                                                "preferred_roles": ["Backend Engineer"],
                                                "skills": ["Python", "Django", "React"],
                                                "education": "BBA",
                                                "projects": ["DoctorQueue", "CareerPilot"],
                                                "experience": [],
                                            }
                                        )
                                    }
                                ]
                            }
                        }
                    ]
                },
            )

        pdf_bytes = build_pdf_bytes(SAMPLE_RESUME_LINES)
        result = asyncio.run(
            run_profile_extraction(
                ProfileInput(pdf_bytes=pdf_bytes),
                extractors=[GeminiProfileExtractor(api_key="test-key")],
                transport=httpx.MockTransport(handler),
            )
        )

        self.assertEqual(result.status, "success")
        self.assertEqual(result.meta.extraction_method, "gemini")
        self.assertEqual(result.profile.name, "Hardik Sharma")
        self.assertEqual(result.profile.projects, ["DoctorQueue", "CareerPilot"])

    def test_llm_failure_falls_back_gracefully_to_heuristic_parser(self):
        pdf_bytes = build_pdf_bytes(SAMPLE_RESUME_LINES)
        result = asyncio.run(
            run_profile_extraction(
                ProfileInput(pdf_bytes=pdf_bytes),
                extractors=[OpenAIProfileExtractor(api_key="test-key")],
                transport=httpx.MockTransport(lambda req: httpx.Response(503, request=req)),
            )
        )

        self.assertEqual(result.status, "partial_success")
        self.assertEqual(result.meta.extraction_method, "heuristic")
        self.assertEqual(result.profile.email, "hardik@example.com")
        self.assertTrue(result.meta.warnings)

    def test_profile_node_returns_langgraph_state(self):
        with without_provider_keys():
            state = asyncio.run(profile_node({"raw_text": "\n".join(SAMPLE_RESUME_LINES)}))

        self.assertEqual(state["profile_status"], "success")
        self.assertEqual(state["candidate_profile"]["name"], "Hardik Sharma")
        self.assertIn("Python", state["candidate_profile"]["skills"])

    def test_agent_returns_records_the_profile_page_can_display(self):
        result = ProfileAgent(extractors=[]).run("\n".join(SAMPLE_RESUME_LINES))

        self.assertEqual(result["status"], "completed")
        self.assertEqual(result["extraction_method"], "heuristic")
        self.assertEqual(
            result["projects"][0],
            {"name": "DoctorQueue", "summary": "Clinic appointment scheduling platform"},
        )
        self.assertEqual(result["experience"][0]["role"], "Software Engineering Intern")
        self.assertEqual(result["experience"][0]["organization"], "Acme Labs")
        self.assertEqual(result["education"][0]["degree"], "BBA in Computer Applications, 2026")
