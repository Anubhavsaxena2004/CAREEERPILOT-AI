import smtplib
import sys
from pathlib import Path
from unittest.mock import MagicMock, patch

from django.contrib.auth import get_user_model
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ai_engine.services.career_tools import get_configured_gemini_keys  # noqa: E402
from candidates.models import CandidateProfile
from career_tools.models import (
    InterviewPracticeSession,
    NetworkContact,
    NetworkMessage,
    ProjectBlueprint,
)

User = get_user_model()


class CareerToolsAPITests(APITestCase):
    """Test Portfolio Pathfinder, AnswerAce, Network Navigator, Gemini key 3, and SMTP."""

    def setUp(self):
        self.user = User.objects.create_user(
            email='tools.user@example.com',
            name='Hardik Talwar',
            password='StrongPassword123!',
        )
        CandidateProfile.objects.create(
            user=self.user,
            skills=['Python', 'Django', 'React.js'],
            preferred_roles=['Full Stack Developer Intern'],
            projects=[{'name': 'CareerPilot AI', 'summary': 'Autonomous career platform'}],
        )
        self.client.force_authenticate(user=self.user)

    @patch.dict(
        'os.environ',
        {
            'GEMINI_API_KEY': '',
            'GEMINI_API_KEY_2': '',
            'GEMINI_API_KEY_3': 'test-key-3',
            'OPENAI_API_KEY': '',
        },
    )
    def test_gemini_api_key_3_is_detected(self):
        self.assertEqual(get_configured_gemini_keys(), ['test-key-3'])

    @patch.dict(
        'os.environ',
        {
            'GEMINI_API_KEY': '',
            'GEMINI_API_KEY_2': '',
            'GEMINI_API_KEY_3': '',
            'OPENAI_API_KEY': '',
        },
    )
    def test_portfolio_pathfinder_diversity_blueprint_save_delete(self):
        gen_res_1 = self.client.post(
            reverse('pathfinder-generate'),
            {
                'current_skills': ['Python', 'Django'],
                'learn_skills': ['Docker'],
                'target_role': 'Backend Engineer Intern',
                'experience_level': 'Entry Level',
                'interests': ['Developer Tools'],
            },
            format='json',
        )
        self.assertEqual(gen_res_1.status_code, status.HTTP_200_OK)
        first_titles = [p['title'] for p in gen_res_1.data['projects']]
        self.assertGreaterEqual(len(first_titles), 3)

        gen_res_2 = self.client.post(
            reverse('pathfinder-generate'),
            {
                'current_skills': ['Python', 'Django'],
                'learn_skills': ['Docker'],
                'target_role': 'Backend Engineer Intern',
                'experience_level': 'Entry Level',
                'interests': ['Developer Tools'],
                'excluded_titles': first_titles,
            },
            format='json',
        )
        self.assertEqual(gen_res_2.status_code, status.HTTP_200_OK)
        second_titles = [p['title'] for p in gen_res_2.data['projects']]
        self.assertTrue(any(t not in first_titles for t in second_titles))

        idea = gen_res_1.data['projects'][0]
        bp_res = self.client.post(
            reverse('pathfinder-blueprint'),
            {'project': idea, 'target_role': 'Backend Engineer Intern'},
            format='json',
        )
        self.assertEqual(bp_res.status_code, status.HTTP_200_OK)
        self.assertIn('roadmap', bp_res.data['blueprint'])

        save_res = self.client.post(
            reverse('pathfinder-save'),
            {
                'title': idea['title'],
                'description': idea['description'],
                'problem_solved': idea['problem_solved'],
                'tech_stack': idea['tech_stack'],
                'difficulty': idea['difficulty'],
                'skills_demonstrated': idea['skills_demonstrated'],
                'estimated_time': idea['estimated_time'],
                'portfolio_impact': idea['portfolio_impact'],
                'target_role': 'Backend Engineer Intern',
                'blueprint': bp_res.data['blueprint'],
            },
            format='json',
        )
        self.assertEqual(save_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(ProjectBlueprint.objects.filter(user=self.user).count(), 1)

        del_res = self.client.delete(reverse('pathfinder-delete', args=[save_res.data['id']]))
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)

    @patch.dict(
        'os.environ',
        {
            'GEMINI_API_KEY': '',
            'GEMINI_API_KEY_2': '',
            'GEMINI_API_KEY_3': '',
            'OPENAI_API_KEY': '',
        },
    )
    def test_answerace_unique_questions_and_star_evaluation(self):
        q1 = self.client.post(
            reverse('answerace-question'),
            {
                'target_role': 'Full Stack Developer Intern',
                'category': 'Behavioral',
                'experience_level': 'Entry Level',
            },
            format='json',
        )
        q2 = self.client.post(
            reverse('answerace-question'),
            {
                'target_role': 'Full Stack Developer Intern',
                'category': 'Behavioral',
                'experience_level': 'Entry Level',
            },
            format='json',
        )
        self.assertEqual(q1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(q2.status_code, status.HTTP_201_CREATED)
        self.assertNotEqual(q1.data['question'], q2.data['question'])

        eval_res = self.client.post(
            reverse('answerace-evaluate'),
            {
                'session_id': q1.data['id'],
                'user_answer': (
                    'First, our API had slow database queries on the dashboard. '
                    'Then I added select_related and verified tests passed.'
                ),
            },
            format='json',
        )
        self.assertEqual(eval_res.status_code, status.HTTP_200_OK)
        self.assertIn('star_analysis', eval_res.data['evaluation'])
        self.assertEqual(InterviewPracticeSession.objects.filter(user=self.user).count(), 2)

    @override_settings(
        SMTP_HOST='smtp.gmail.com',
        SMTP_PORT=587,
        SMTP_SECURE=False,
        SMTP_USER='sender@gmail.com',
        SMTP_PASS='abcd1234abcd1234',
        SMTP_FROM='sender@gmail.com',
    )
    @patch('career_tools.email_service.smtplib.SMTP')
    def test_network_navigator_real_smtp_send_and_failure_handling(self, mock_smtp_cls):
        smtp_instance = MagicMock()
        smtp_instance.noop.return_value = (250, b'OK')
        smtp_instance.send_message.return_value = {}
        mock_smtp_cls.return_value = smtp_instance
        smtp_instance.__enter__.return_value = smtp_instance

        status_res = self.client.get(reverse('network-smtp-status'))
        self.assertEqual(status_res.status_code, status.HTTP_200_OK)
        self.assertTrue(status_res.data['connected'])

        contact = NetworkContact.objects.create(
            user=self.user,
            name='Priya Nair',
            job_title='Senior Engineer',
            company='Razorpay',
            email='priya@example.com',
        )
        msg = NetworkMessage.objects.create(
            user=self.user,
            contact=contact,
            message_type='referral_email',
            recipient_email='priya@example.com',
            subject='Referral Inquiry',
            body='Hello Priya, reaching out about Full Stack Intern.',
        )

        send_res = self.client.post(
            reverse('network-message-send', args=[msg.id]),
            {'mode': 'email'},
            format='json',
        )
        self.assertEqual(send_res.status_code, status.HTTP_200_OK)
        self.assertEqual(send_res.data['delivery']['delivery_mode'], 'smtp')
        self.assertIn('message_id', send_res.data['delivery'])
        smtp_instance.starttls.assert_called()
        smtp_instance.login.assert_called_with('sender@gmail.com', 'abcd1234abcd1234')

        # Verify SMTP auth failure never returns fake success
        smtp_instance.login.side_effect = smtplib.SMTPAuthenticationError(535, b'Bad credentials')
        fail_res = self.client.post(
            reverse('network-message-send', args=[msg.id]),
            {'mode': 'email'},
            format='json',
        )
        self.assertEqual(fail_res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('authentication failed', fail_res.data['detail'].lower())
