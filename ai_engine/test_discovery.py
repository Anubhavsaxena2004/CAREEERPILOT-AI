import asyncio
import unittest

import httpx

from ai_engine.agents.discovery_agent import DiscoveryAgent, run_discovery
from ai_engine.schemas.discovery import (
    CandidateProfile,
    DiscoveryInput,
    NormalizedOpportunity,
)
from ai_engine.services.discovery.cache import DiscoveryCache
from ai_engine.services.discovery.dedup import (
    canonicalize_url,
    deduplicate_opportunities,
)
from ai_engine.services.discovery.filter import filter_and_rank
from ai_engine.services.discovery.query_builder import build_search_queries
from ai_engine.services.discovery.sources.adzuna import AdzunaSource
from ai_engine.services.discovery.sources.base import BaseJobSource, ProviderUnavailable
from ai_engine.services.discovery.sources.greenhouse import GreenhouseSource
from ai_engine.testing import without_provider_keys


def opportunity(
    *,
    source="jooble",
    title="Backend Engineer",
    company="Example Technologies",
    location="Bengaluru, India",
    url="https://jobs.example/role?utm_source=feed",
    description="Build Python and Django services.",
    ats="external",
):
    return NormalizedOpportunity(
        source=source,
        external_id=f"{source}-1",
        company_name=company,
        role_title=title,
        location=location,
        description=description,
        apply_url=url,
        ats_platform=ats,
    )


class DiscoveryUtilityTests(unittest.TestCase):
    def test_query_builder_deduplicates_roles_and_uses_primary_skill(self):
        request = DiscoveryInput(
            candidate_profile=CandidateProfile(skills=["Python", "Django"]),
            preferred_roles=["Backend Engineer", "backend engineer", "Platform Engineer"],
        )
        self.assertEqual(
            build_search_queries(request),
            ["Backend Engineer", "Python Backend Engineer", "Platform Engineer"],
        )

    def test_canonical_url_removes_tracking_parameters(self):
        self.assertEqual(
            canonicalize_url("HTTPS://Jobs.Example/role/?utm_source=board&id=3#apply"),
            "https://jobs.example/role?id=3",
        )

    def test_dedup_prefers_direct_ats_listing_and_removes_tracking(self):
        aggregator = opportunity()
        direct = opportunity(
            source="greenhouse",
            url="https://jobs.example/role?gh_src=campaign",
            ats="greenhouse",
        )

        results = deduplicate_opportunities([aggregator, direct])

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].source, "greenhouse")
        self.assertEqual(results[0].apply_url, "https://jobs.example/role")

    def test_dedup_recognises_a_repeat_of_the_very_first_link(self):
        first = opportunity(location="Bengaluru, India")
        repeat = opportunity(location="Bangalore, Karnataka")

        self.assertEqual(len(deduplicate_opportunities([first, repeat])), 1)

    def test_entry_level_filter_removes_senior_roles_and_ranks_skill_overlap(self):
        candidate = CandidateProfile(skills=["Python", "Django"])
        junior = opportunity(
            title="Backend Engineer",
            description="Build Python and Django APIs.",
        )
        senior = opportunity(
            title="Senior Backend Engineer",
            url="https://jobs.example/senior",
            description="Requires 8 years of experience.",
        )

        results = filter_and_rank(
            [senior, junior],
            profile=candidate,
            preferred_roles=["Backend Engineer"],
            max_results=10,
        )

        self.assertEqual([item.role_title for item in results], ["Backend Engineer"])
        self.assertEqual(results[0].pre_filter_score, 0.9)
        self.assertEqual(results[0].requirements, ["django", "python"])

    def test_remote_roles_are_excluded_when_candidate_opts_out(self):
        results = filter_and_rank(
            [opportunity(location="Remote · India")],
            profile=CandidateProfile(),
            preferred_roles=[],
            max_results=10,
            remote_ok=False,
        )
        self.assertEqual(results, [])


class StubSource(BaseJobSource):
    name = "greenhouse"

    def __init__(self, results=None, error=None):
        self.results = results or []
        self.error = error
        self.calls = 0
        self.locations = []

    def is_configured(self):
        return True

    async def search(self, client, query, location, limit=20):
        self.calls += 1
        self.locations.append(location)
        if self.error:
            raise self.error
        return self.results


class DiscoveryAgentTests(unittest.TestCase):
    def setUp(self):
        DiscoveryCache.clear_memory()

    def test_pipeline_caches_results_and_returns_metrics(self):
        source = StubSource(results=[opportunity(source="greenhouse", ats="greenhouse")])
        request = DiscoveryInput(
            candidate_profile=CandidateProfile(skills=["Python"]),
            preferred_roles=["Backend Engineer"],
            location="India",
        )

        first = asyncio.run(run_discovery(request, sources=[source]))
        second = asyncio.run(run_discovery(request, sources=[source]))

        self.assertEqual(first.status, "success")
        self.assertEqual(first.meta.filtered_count, 1)
        expected_queries = len(build_search_queries(request))
        self.assertEqual(second.meta.cache_hits, expected_queries)
        self.assertEqual(source.calls, expected_queries)

    def test_failed_provider_is_reported_without_exposing_exception_text(self):
        source = StubSource(error=ValueError("private provider response"))
        request = DiscoveryInput(
            candidate_profile=CandidateProfile(),
            preferred_roles=["Backend Engineer"],
        )

        result = asyncio.run(run_discovery(request, sources=[source]))

        self.assertEqual(result.status, "failed")
        self.assertEqual(
            result.meta.errors[0].error,
            "Provider request failed (ValueError).",
        )

    def test_missing_providers_is_reported_as_a_failure(self):
        request = DiscoveryInput(candidate_profile=CandidateProfile())
        result = asyncio.run(run_discovery(request, sources=[]))

        self.assertEqual(result.status, "failed")
        self.assertEqual(
            result.meta.errors[0].error,
            "No job providers are configured.",
        )

    def test_greenhouse_adapter_normalizes_public_board_response(self):
        def handler(request):
            return httpx.Response(
                200,
                json={
                    "jobs": [
                        {
                            "id": 42,
                            "title": "Python Backend Engineer",
                            "location": {"name": "Remote · India"},
                            "content": "<p>Build <b>Python</b> services.</p>",
                            "absolute_url": "https://boards.greenhouse.io/example/jobs/42",
                            "updated_at": "2026-01-10T12:00:00Z",
                        }
                    ]
                },
            )

        async def run():
            transport = httpx.MockTransport(handler)
            async with httpx.AsyncClient(transport=transport) as client:
                source = GreenhouseSource(
                    [("example", "Example Co", "https://example.com")]
                )
                return await source.search(
                    client,
                    query="Python Backend Engineer",
                    location="India",
                    remote_ok=True,
                )

        results = asyncio.run(run())

        self.assertEqual(len(results), 1)
        self.assertEqual(results[0].description, "Build Python services.")
        self.assertEqual(results[0].source, "greenhouse")

    def test_greenhouse_reports_when_every_configured_board_is_unavailable(self):
        async def run():
            transport = httpx.MockTransport(
                lambda request: httpx.Response(503, request=request)
            )
            async with httpx.AsyncClient(transport=transport) as client:
                source = GreenhouseSource(
                    [("example", "Example Co", "https://example.com")]
                )
                with self.assertRaises(ProviderUnavailable):
                    await source.search(
                        client,
                        query="Python Engineer",
                        location="India",
                    )

        asyncio.run(run())

    def test_greenhouse_ranks_title_matches_before_applying_the_limit(self):
        downloads = []

        def handler(request):
            board = request.url.path.split("/")[3]
            downloads.append(board)
            titles = ["Account Executive"] * 5 if board == "big" else ["Python Developer"]
            jobs = [
                {
                    "id": f"{board}-{number}",
                    "title": title,
                    "location": {"name": "Remote"},
                    "content": "Work with our developer platform.",
                    "absolute_url": f"https://boards.greenhouse.io/{board}/jobs/{number}",
                }
                for number, title in enumerate(titles)
            ]
            return httpx.Response(200, json={"jobs": jobs})

        async def run():
            async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
                source = GreenhouseSource([("big", "Big", ""), ("small", "Small", "")])
                return await asyncio.gather(
                    source.search(client, query="Python Developer", location="", limit=3),
                    source.search(client, query="Developer", location="", limit=3),
                )

        first, _ = asyncio.run(run())

        self.assertEqual(first[0].role_title, "Python Developer")
        self.assertEqual(sorted(downloads), ["big", "small"])

    def test_adzuna_searches_remote_as_a_keyword_not_a_place(self):
        requests = []

        def handler(request):
            requests.append(request)
            return httpx.Response(200, json={"results": []})

        async def run():
            async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
                for location in ("Remote", "Pune"):
                    await AdzunaSource().search(client, query="Python Intern", location=location)

        asyncio.run(run())

        remote, pune = (request.url.params for request in requests)
        self.assertEqual(remote["what"], "Python Intern remote")
        self.assertNotIn("where", remote)
        self.assertEqual((pune["what"], pune["where"]), ("Python Intern", "Pune"))

    def test_agent_searches_the_place_and_returns_backend_listing_keys(self):
        source = StubSource(results=[opportunity(source="greenhouse", ats="greenhouse")])

        result = DiscoveryAgent(sources=[source]).run(["Backend Engineer"], ["Python"], "Remote / India")

        self.assertEqual(result["status"], "completed")
        self.assertEqual(set(source.locations), {"India"})
        self.assertEqual(result["query_params"]["location"], "Remote / India")
        self.assertEqual(result["total_found"], 1)
        listing = result["opportunities"][0]
        self.assertEqual(listing["company_name"], "Example Technologies")
        self.assertEqual(listing["role"], "Backend Engineer")
        self.assertEqual(listing["application_url"], "https://jobs.example/role")

    def test_agent_names_the_provider_that_has_no_key(self):
        with without_provider_keys():
            result = DiscoveryAgent().run(["Backend Engineer"], ["Python"], sources=["adzuna"])

        self.assertEqual(result["status"], "failed")
        self.assertEqual(list(result["provider_errors"]), ["adzuna"])
        self.assertIn(".env", result["provider_errors"]["adzuna"])
