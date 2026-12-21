from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from agents.models import AgentExecution
from applications.models import Application
from candidates.models import CandidateProfile
from companies.models import Company
from opportunities.models import MatchResult, Opportunity
from outreach.models import EmailDraft
from resumes.models import Resume
from workflows.models import WorkflowHistory

User = get_user_model()

DEMO_EMAIL = 'demo@careerpilot.ai'
DEMO_PASSWORD = 'Demo@12345'


class Command(BaseCommand):
    help = 'Seed idempotent Demo Mode data for CareerPilot AI local demonstrations.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Allow seeding even when DEBUG=False.',
        )

    def handle(self, *args, **options):
        if not settings.DEBUG and not options['force']:
            raise CommandError(
                'Refusing to seed demo data when DEBUG=False. Pass --force to override.'
            )

        counts = {}

        # 1. Demo User
        user, user_created = User.objects.get_or_create(
            email=DEMO_EMAIL,
            defaults={'name': 'Hardik Talwar', 'is_active': True},
        )
        user.name = 'Hardik Talwar'
        user.set_password(DEMO_PASSWORD)
        user.save()
        counts['users'] = 1

        # 2. Demo Candidate Profile
        profile, _ = CandidateProfile.objects.update_or_create(
            user=user,
            defaults={
                'skills': [
                    'Python',
                    'Django',
                    'React.js',
                    'JavaScript',
                    'C++',
                    'SQL',
                    'REST APIs',
                    'Git and GitHub',
                ],
                'education': [
                    {
                        'degree': 'B.Tech Computer Science and Engineering (AI)',
                        'institution': 'Engineering University',
                        'status': 'Undergraduate',
                    }
                ],
                'experience': [
                    {
                        'role': 'Social Media Intern',
                        'organization': 'Digital Growth Studio',
                        'summary': 'Managed content calendars, analytics, and campaign outreach.',
                    },
                    {
                        'role': 'Full-Stack Project Development',
                        'organization': 'Academic & Open-Source',
                        'summary': 'Built end-to-end Django REST + React applications with SQLite/SQL.',
                    },
                ],
                'projects': [
                    {
                        'name': 'CareerPilot AI',
                        'summary': 'Autonomous multi-agent career execution platform built with Django, DRF, and React.',
                    },
                    {
                        'name': 'Tinku',
                        'summary': 'Interactive assistant project focused on Python automation and user workflows.',
                    },
                    {
                        'name': 'DoctorQueue',
                        'summary': 'Smart clinic appointment and queue management web application.',
                    },
                    {
                        'name': 'TechNeekX Reporting System',
                        'summary': 'Structured reporting and analytics system built with REST APIs and SQL.',
                    },
                ],
                'preferred_roles': [
                    'Full Stack Developer Intern',
                    'Python Developer Intern',
                    'AI/ML Intern',
                    'Software Engineer Intern',
                ],
                'preferred_location': 'Remote / India',
            },
        )
        counts['profiles'] = 1

        # 3. Example Resume Record (no fake PDF file)
        Resume.objects.update_or_create(
            user=user,
            file_hash='demo-resume-hardik-talwar-v1',
            defaults={
                'file': '',
                'extracted_text': (
                    'HARDIK TALWAR\n'
                    'B.Tech Computer Science and Engineering (AI)\n'
                    'Location: Remote / India\n\n'
                    'SKILLS\n'
                    'Python, Django, React.js, JavaScript, C++, SQL, REST APIs, Git and GitHub\n\n'
                    'EXPERIENCE\n'
                    '- Social Media Intern: Content strategy, analytics, and campaign coordination.\n'
                    '- Full-Stack Project Development: Designed and shipped Django + React web apps.\n\n'
                    'PROJECTS\n'
                    '- CareerPilot AI: Autonomous career execution platform (Django, DRF, React, SQLite).\n'
                    '- Tinku: Python workflow assistant.\n'
                    '- DoctorQueue: Healthcare appointment queue system.\n'
                    '- TechNeekX Reporting System: Automated reporting and SQL analytics tool.\n'
                ),
            },
        )
        counts['resumes'] = 1

        # 4. Demo Companies (8 companies with research metadata)
        companies_spec = [
            {
                'name': 'Google',
                'website': 'https://about.google',
                'description': (
                    '[Sample Company Research] Industry: Cloud & AI Software | '
                    'Products & Services: Search, Google Cloud, Android, Workspace, Gemini AI | '
                    'Tech Stack: Python, C++, Go, TypeScript, Distributed Systems.'
                ),
            },
            {
                'name': 'Microsoft',
                'website': 'https://www.microsoft.com',
                'description': (
                    '[Sample Company Research] Industry: Enterprise Cloud & Developer Tools | '
                    'Products & Services: Azure, GitHub, VS Code, Microsoft 365, Copilot | '
                    'Tech Stack: TypeScript, React, Python, C++, C#, Azure.'
                ),
            },
            {
                'name': 'Amazon',
                'website': 'https://www.aboutamazon.com',
                'description': (
                    '[Sample Company Research] Industry: E-Commerce & Cloud Infrastructure | '
                    'Products & Services: AWS, Amazon Retail, Prime, Alexa | '
                    'Tech Stack: Java, Python, C++, React, AWS, REST APIs.'
                ),
            },
            {
                'name': 'Atlassian',
                'website': 'https://www.atlassian.com',
                'description': (
                    '[Sample Company Research] Industry: Collaboration & DevOps SaaS | '
                    'Products & Services: Jira, Confluence, Bitbucket, Trello | '
                    'Tech Stack: React, JavaScript, TypeScript, Java, Python, REST APIs.'
                ),
            },
            {
                'name': 'Zoho',
                'website': 'https://www.zoho.com',
                'description': (
                    '[Sample Company Research] Industry: Enterprise SaaS | '
                    'Products & Services: Zoho CRM, Zoho Books, Zoho Desk, Zoho Creator | '
                    'Tech Stack: Java, Python, JavaScript, SQL, React.'
                ),
            },
            {
                'name': 'Razorpay',
                'website': 'https://razorpay.com',
                'description': (
                    '[Sample Company Research] Industry: FinTech & Payments | '
                    'Products & Services: Payment Gateway, RazorpayX, Payroll, POS | '
                    'Tech Stack: Python, Go, PHP, React, JavaScript, SQL, REST APIs.'
                ),
            },
            {
                'name': 'Adobe',
                'website': 'https://www.adobe.com',
                'description': (
                    '[Sample Company Research] Industry: Creative & Digital Experience Cloud | '
                    'Products & Services: Creative Cloud, Acrobat, Experience Cloud, Firefly | '
                    'Tech Stack: C++, JavaScript, React, Python, REST APIs.'
                ),
            },
            {
                'name': 'Infosys',
                'website': 'https://www.infosys.com',
                'description': (
                    '[Sample Company Research] Industry: IT Consulting & Digital Services | '
                    'Products & Services: Infosys Topaz, Finacle, Cloud & Data Engineering | '
                    'Tech Stack: Python, Java, SQL, React, Django, Cloud.'
                ),
            },
        ]

        company_map = {}
        for c in companies_spec:
            obj, _ = Company.objects.update_or_create(
                name=c['name'],
                defaults={'website': c['website'], 'description': c['description']},
            )
            company_map[c['name']] = obj
        counts['companies'] = len(company_map)

        # 5. Demo Opportunities (14 sample listings)
        opportunities_spec = [
            ('Google', 'Python Developer Intern', 'Bengaluru, India', 'Hybrid', 'Internship',
             ['python', 'sql', 'rest apis', 'git and github'], 90.0),
            ('Microsoft', 'Full Stack Developer Intern', 'Hyderabad, India', 'Hybrid', 'Internship',
             ['python', 'django', 'react.js', 'javascript', 'sql', 'azure'], 88.0),
            ('Amazon', 'Software Engineer Intern', 'Bengaluru, India', 'Onsite', 'Internship',
             ['python', 'c++', 'sql', 'rest apis', 'aws'], 82.0),
            ('Atlassian', 'React Developer Intern', 'Remote', 'Remote', 'Internship',
             ['react.js', 'javascript', 'rest apis', 'git and github', 'typescript'], 85.0),
            ('Zoho', 'Django Backend Developer Intern', 'Chennai, India', 'Onsite', 'Internship',
             ['python', 'django', 'sql', 'rest apis', 'git and github'], 92.0),
            ('Razorpay', 'Full Stack Developer Intern', 'Bengaluru, India', 'Hybrid', 'Internship',
             ['python', 'react.js', 'javascript', 'sql', 'rest apis'], 89.0),
            ('Adobe', 'AI/ML Intern', 'Noida, India', 'Hybrid', 'Internship',
             ['python', 'c++', 'sql', 'pytorch', 'machine learning'], 76.0),
            ('Infosys', 'Data Analyst Intern', 'Pune, India', 'Hybrid', 'Internship',
             ['python', 'sql', 'power bi', 'statistics', 'excel'], 68.0),
            ('Google', 'AI/ML Intern', 'Remote', 'Remote', 'Internship',
             ['python', 'c++', 'tensorflow', 'machine learning', 'git and github'], 74.0),
            ('Microsoft', 'Python Developer Intern', 'Remote', 'Remote', 'Internship',
             ['python', 'django', 'rest apis', 'sql', 'git and github'], 91.0),
            ('Razorpay', 'Django Backend Developer Intern', 'Remote', 'Remote', 'Internship',
             ['python', 'django', 'sql', 'rest apis', 'redis'], 86.0),
            ('Atlassian', 'Software Engineer Intern', 'Bengaluru, India', 'Hybrid', 'Internship',
             ['javascript', 'react.js', 'python', 'rest apis', 'docker'], 84.0),
            ('Zoho', 'React Developer Intern', 'Chennai, India', 'Onsite', 'Internship',
             ['react.js', 'javascript', 'html', 'css', 'rest apis'], 80.0),
            ('Amazon', 'Data Analyst Intern', 'Hyderabad, India', 'Hybrid', 'Internship',
             ['sql', 'python', 'tableau', 'etl'], 65.0),
        ]

        opp_objects = []
        candidate_skills_lower = {s.lower() for s in profile.skills}

        for idx, (comp_name, role, location, work_mode, exp_level, reqs, demo_score) in enumerate(opportunities_spec, start=1):
            company = company_map[comp_name]
            opp, _ = Opportunity.objects.update_or_create(
                company=company,
                role=role,
                location=location,
                defaults={
                    'description': (
                        f'[DEMO DATA] Illustrative {role} opportunity at {comp_name} ({work_mode}, {exp_level}). '
                        f'Focuses on {", ".join(reqs)}.'
                    ),
                    'work_mode': work_mode,
                    'experience_level': exp_level,
                    'requirements': reqs,
                    'application_url': f'https://demo.careerpilot.ai/opportunities/{idx}',
                    'source': 'demo',
                },
            )
            opp_objects.append((opp, demo_score))

            matching = [r for r in reqs if r in candidate_skills_lower]
            missing = [r for r in reqs if r not in candidate_skills_lower]
            explanation = (
                f'[Sample AI Analysis] Illustrative match score of {demo_score:.0f}% based on '
                f'{len(matching)} matching skill(s) ({", ".join(matching) or "none"})'
            )
            if missing:
                explanation += f' and {len(missing)} skill gap(s) ({", ".join(missing)}).'
            else:
                explanation += '.'

            MatchResult.objects.update_or_create(
                profile=profile,
                opportunity=opp,
                defaults={
                    'score': demo_score,
                    'matching_skills': matching,
                    'missing_skills': missing,
                    'explanation': explanation,
                },
            )

        counts['opportunities'] = len(opp_objects)
        counts['match_results'] = len(opp_objects)

        # 6. Demo Application Tracker (2 Applied, 2 Pending, 1 Interview, 1 Rejected, 1 Contacted)
        tracker_specs = [
            (0, Application.Status.SUBMITTED, timezone.now()),
            (1, Application.Status.SUBMITTED, timezone.now()),
            (2, Application.Status.PENDING, None),
            (3, Application.Status.PENDING, None),
            (4, Application.Status.INTERVIEW, timezone.now()),
            (5, Application.Status.REJECTED, timezone.now()),
            (6, Application.Status.CONTACTED, timezone.now()),
        ]
        for opp_idx, app_status, applied_dt in tracker_specs:
            opp, _ = opp_objects[opp_idx]
            Application.objects.update_or_create(
                user=user,
                opportunity=opp,
                defaults={'status': app_status, 'applied_date': applied_dt},
            )
        counts['applications'] = len(tracker_specs)

        # 7. Demo Email Drafts (4 personalized drafts)
        drafts_spec = [
            (
                company_map['Google'],
                'Interest in Python Developer Intern at Google',
                (
                    'Hi Google University Recruiting Team,\n\n'
                    'Recipient: recruiting-placeholder@google.example\n\n'
                    'My name is Hardik Talwar, a B.Tech CSE (AI) student. I recently built CareerPilot AI '
                    'and the TechNeekX Reporting System using Python, Django, REST APIs, and SQL.\n\n'
                    'I would welcome the opportunity to be considered for the Python Developer Intern role.\n\n'
                    'Best regards,\nHardik Talwar'
                ),
                EmailDraft.Status.PENDING_APPROVAL,
            ),
            (
                company_map['Razorpay'],
                'Application Follow-Up: Full Stack Developer Intern at Razorpay',
                (
                    'Hi Razorpay Engineering Team,\n\n'
                    'Recipient: talent-placeholder@razorpay.example\n\n'
                    'I am Hardik Talwar, passionate about building reliable FinTech & SaaS backends with '
                    'Python, Django, React.js, and SQL. Projects like DoctorQueue and CareerPilot AI reflect my '
                    'end-to-end full-stack experience.\n\n'
                    'Thank you for your time!\nHardik Talwar'
                ),
                EmailDraft.Status.PENDING_APPROVAL,
            ),
            (
                company_map['Zoho'],
                'Reaching Out: Django Backend Developer Intern at Zoho',
                (
                    'Hi Zoho Campus Hiring Team,\n\n'
                    'Recipient: campus-placeholder@zoho.example\n\n'
                    'I admire Zoho’s SaaS engineering culture and would love to contribute as a Django Backend '
                    'Developer Intern. My stack includes Python, Django, SQL, REST APIs, and Git.\n\n'
                    'Best regards,\nHardik Talwar'
                ),
                EmailDraft.Status.APPROVED,
            ),
            (
                company_map['Atlassian'],
                'React Developer Intern Inquiry — Hardik Talwar',
                (
                    'Hi Atlassian Recruiting Team,\n\n'
                    'Recipient: university-placeholder@atlassian.example\n\n'
                    'I built responsive React.js + JavaScript interfaces for CareerPilot AI and DoctorQueue, '
                    'and would love to explore the React Developer Intern role.\n\n'
                    'Warm regards,\nHardik Talwar'
                ),
                EmailDraft.Status.SENT,
            ),
        ]
        for comp, subject, body, draft_status in drafts_spec:
            EmailDraft.objects.update_or_create(
                user=user,
                company=comp,
                subject=subject,
                defaults={'body': body, 'status': draft_status},
            )
        counts['email_drafts'] = len(drafts_spec)

        # 8. Demo Agent Execution Logs & Workflow History (idempotent)
        if not AgentExecution.objects.filter(user=user).exists():
            AgentExecution.objects.bulk_create(
                [
                    AgentExecution(
                        user=user,
                        agent_name='profile_agent',
                        input_data={'demo': True},
                        output_data={'skills_count': 8},
                        status=AgentExecution.Status.COMPLETED,
                    ),
                    AgentExecution(
                        user=user,
                        agent_name='discovery_agent',
                        input_data={'source': 'demo'},
                        output_data={'stored_count': 14},
                        status=AgentExecution.Status.COMPLETED,
                    ),
                    AgentExecution(
                        user=user,
                        agent_name='research_agent',
                        input_data={'companies': 8},
                        output_data={'status': 'sample_research_ready'},
                        status=AgentExecution.Status.COMPLETED,
                    ),
                    AgentExecution(
                        user=user,
                        agent_name='outreach_agent',
                        input_data={'drafts': 4},
                        output_data={'pending_approval': 2},
                        status=AgentExecution.Status.COMPLETED,
                    ),
                ]
            )
        counts['agent_executions'] = AgentExecution.objects.filter(user=user).count()

        if not WorkflowHistory.objects.filter(user=user).exists():
            WorkflowHistory.objects.create(
                user=user,
                action='demo_mode_seeded',
                result=counts,
            )

        self.stdout.write(
            self.style.SUCCESS(f'Demo data seeded successfully: {counts}')
        )
