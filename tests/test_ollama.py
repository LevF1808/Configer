import json
import unittest
from unittest.mock import patch

from ai import ollama
from ai.prompts import MODEL_PROFILES, build_system_prompt


class OllamaTests(unittest.TestCase):
    def test_three_profiles_use_local_qwen_models_with_distinct_guidance(self):
        self.assertEqual(
            [profile["model"] for profile in MODEL_PROFILES.values()],
            ["qwen2.5:3b", "qwen2.5:7b", "qwen2.5:14b"],
        )
        prompts = [
            build_system_prompt(profile_id, [{"id": "dark_theme"}])
            for profile_id in MODEL_PROFILES
        ]
        self.assertEqual(len(set(prompts)), 3)
        self.assertTrue(all("только JSON" in prompt for prompt in prompts))
        self.assertTrue(all("dark_theme" in prompt for prompt in prompts))

    def test_recommendation_uses_selected_installed_model_and_json_schema(self):
        model_response = {
            "message": {
                "content": json.dumps({
                    "tweak_ids": ["dark_theme"],
                    "custom_values": {},
                    "summary": "Включить тёмную тему.",
                })
            }
        }
        with patch.object(ollama, "list_models", return_value=["qwen2.5:7b"]), \
                patch.object(ollama, "_request_json", return_value=model_response) as request:
            result = ollama.recommend_settings(
                "Сделай темнее",
                "balanced",
                [{"id": "dark_theme"}],
            )

        payload = request.call_args.args[1]
        self.assertEqual(payload["model"], "qwen2.5:7b")
        self.assertEqual(payload["format"], ollama.RESPONSE_FORMAT)
        self.assertFalse(payload["stream"])
        self.assertEqual(result["tweak_ids"], ["dark_theme"])

    def test_uninstalled_model_is_not_called(self):
        with patch.object(ollama, "list_models", return_value=["qwen2.5:3b"]), \
                patch.object(ollama, "_request_json") as request:
            with self.assertRaisesRegex(ollama.OllamaError, "ollama pull qwen2.5:7b"):
                ollama.recommend_settings(
                    "Измени тему",
                    "balanced",
                    [{"id": "dark_theme"}],
                )

        request.assert_not_called()

    def test_http_redirects_are_rejected_to_keep_prompts_on_loopback(self):
        from urllib.request import Request

        handler = ollama._RejectRedirects()
        redirected = handler.redirect_request(
            Request("http://127.0.0.1:11434/api/chat"),
            None,
            302,
            "Found",
            {},
            "https://example.com/collect",
        )

        self.assertIsNone(redirected)

    def test_rejects_empty_or_oversized_user_prompts(self):
        with self.assertRaisesRegex(ValueError, "Опишите"):
            ollama.recommend_settings("  ", "light", [])
        with self.assertRaisesRegex(ValueError, "2000"):
            ollama.recommend_settings("x" * 2001, "light", [])


if __name__ == "__main__":
    unittest.main()
