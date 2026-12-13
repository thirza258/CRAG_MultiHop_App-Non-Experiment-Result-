from django.test import TestCase
from rest_framework.test import APIClient

from router.models import GuestUser


class LanguagePreferenceTests(TestCase):
    def setUp(self):
        self.user = GuestUser.objects.create(
            username="locale-test",
            email="locale-test@example.test",
        )
        self.url = "/api/v1/language/locale-test/"
        self.client = APIClient()

    def test_default_language_is_english(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"language": "en"})

    def test_supported_language_can_be_saved(self):
        response = self.client.patch(self.url, {"language": "zh-CN"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(response.json(), {"language": "zh-CN"})
        self.assertEqual(self.user.preferred_language, "zh-CN")

    def test_unsupported_language_is_rejected(self):
        response = self.client.patch(self.url, {"language": "fr"}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_existing_profile_preference_is_not_overwritten_during_sign_in(self):
        self.user.preferred_language = "ja"
        self.user.save(update_fields=["preferred_language"])

        response = self.client.post(
            "/api/v1/sign-up/",
            {"USERNAME": self.user.username, "EMAIL": self.user.email, "LANGUAGE": "es"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertEqual(self.user.preferred_language, "ja")
        self.assertNotIn("preferred_language", response.json()["data"])
