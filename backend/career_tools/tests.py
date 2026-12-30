from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from candidates.models import CandidateProfile
from career_tools.models import (
    InterviewPracticeSession,
    NetworkContact,
    NetworkMessage,
    ProjectBlueprint,
)

User = get_user_model()


class CareerToolsAPITests(APITestCase):
    """Test Portfolio Pathfinder, AnswerAce, and Network Navigator APIs."""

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

    @patch.dict('os.environ', {'OPENAI_API_KEY': '', 'GEMINI_API_KEY': ''})
    def test_portfolio_pathfinder_generate_blueprint_save_delete(self):
        gen_res = self.client.post(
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
        self.assertEqual(gen_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(gen_res.data['projects']), 3)
        idea = gen_res.data['projects'][0]

        bp_res = self.client.post(
            reverse('pathfinder-blueprint'),
            {'project': idea, 'target_role': 'Backend Engineer Intern'},
            format='json',
        )
        self.assertEqual(bp_res.status_code, status.HTTP_200_OK)
        self.assertIn('roadmap', bp_res.data['blueprint'])
        self.assertIn('readme_starter', bp_res.data['blueprint'])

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
        self.assertEqual(ProjectBlueprint.objects.filter(user=self.user).count(), 0)

    @patch.dict('os.environ', {'OPENAI_API_KEY': '', 'GEMINI_API_KEY': ''})
    def test_answerace_question_and_behavioral_star_evaluation(self):
        q_res = self.client.post(
            reverse('answerace-question'),
            {
                'target_role': 'Full Stack Developer Intern',
                'category': 'Behavioral',
                'experience_level': 'Entry Level',
            },
            format='json',
        )
        self.assertEqual(q_res.status_code, status.HTTP_201_CREATED)
        session_id = q_res.data['id']

        eval_res = self.client.post(
            reverse('answerace-evaluate'),
            {
                'session_id': session_id,
                'user_answer': (
                    'First, our API had slow database queries on the dashboard. '
                    'Then I added select_related and verified tests passed, reducing queries.'
                ),
            },
            format='json',
        )
        self.assertEqual(eval_res.status_code, status.HTTP_200_OK)
        self.assertIsNotNone(eval_res.data['score'])
        self.assertIn('star_analysis', eval_res.data['evaluation'])
        self.assertEqual(eval_res.data['attempts_count'], 1)
        self.assertEqual(InterviewPracticeSession.objects.filter(user=self.user).count(), 1)

    @override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
    @patch.dict('os.environ', {'OPENAI_API_KEY': '', 'GEMINI_API_KEY': ''})
    def test_network_navigator_discover_save_generate_and_approved_send(self):
        disc_res = self.client.post(
            reverse('network-discover'),
            {'company': 'Razorpay', 'target_role': 'Full Stack Intern', 'contact_type': 'Alumni'},
            format='json',
        )
        self.assertEqual(disc_res.status_code, status.HTTP_200_OK)
        self.assertTrue(disc_res.data['is_demo'])
        demo_contact = disc_res.data['contacts'][0]

        save_contact = self.client.post(reverse('network-contacts'), demo_contact, format='json')
        self.assertEqual(save_contact.status_code, status.HTTP_201_CREATED)
        contact_id = save_contact.data['id']

        gen_msg = self.client.post(
            reverse('network-message-generate'),
            {'contact_id': contact_id, 'target_role': 'Full Stack Intern', 'message_type': 'referral_email'},
            format='json',
        )
        self.assertEqual(gen_msg.status_code, status.HTTP_201_CREATED)
        msg_id = gen_msg.data['id']
        self.assertEqual(gen_msg.data['status'], NetworkMessage.Status.DRAFT)

        send_res = self.client.post(
            reverse('network-message-send', args=[msg_id]),
            {
                'recipient_email': 'alumni-demo@razorpay.example',
                'subject': 'Referral Inquiry',
                'body': 'Hello, reaching out regarding Full Stack Intern.',
                'mode': 'email',
            },
            format='json',
        )
        self.assertEqual(send_res.status_code, status.HTTP_200_OK)
        self.assertEqual(send_res.data['message']['status'], NetworkMessage.Status.SENT)
        self.assertEqual(len(mail.outbox), 1)
        contact = NetworkContact.objects.get(pk=contact_id)
        self.assertEqual(contact.status, NetworkContact.Status.CONTACTED)
