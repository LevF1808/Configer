import json
import os
import tempfile
import unittest
from io import BytesIO
from pathlib import Path
from unittest.mock import Mock, patch

from ai import ollama
from ai.prompts import MODEL_PROFILES, build_system_prompt


class OllamaTests(unittest.TestCase):
    def test_three_profiles_use_qwen3_models_under_five_gb_with_distinct_guidance(self):
        self.assertEqual(
            [profile["model"] for profile in MODEL_PROFILES.values()],
            ["qwen3:0.6b", "qwen3:1.7b", "qwen3:4b"],
        )
        self.assertTrue(
            all(profile["size_mb"] < 5000 for profile in MODEL_PROFILES.values())
        )
        prompts = [
            build_system_prompt(profile_id, [{"id": "dark_theme"}])
            for profile_id in MODEL_PROFILES
        ]
        self.assertEqual(len(set(prompts)), 3)
        self.assertTrue(all("только JSON" in prompt for prompt in prompts))
        self.assertTrue(all("dark_theme" in prompt for prompt in prompts))
        english_prompt = build_system_prompt(
            "balanced",
            [{"id": "dark_theme"}],
            "en",
        )
        self.assertIn("Return only JSON", english_prompt)
        self.assertIn("briefly in English", english_prompt)

    def test_recommendation_rejects_an_unsupported_language(self):
        with patch.object(ollama, "list_models") as list_models:
            with self.assertRaisesRegex(ValueError, "ru.*en"):
                ollama.recommend_settings(
                    "Change the theme",
                    "light",
                    [],
                    "fr",
                )

        list_models.assert_not_called()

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
        with patch.object(ollama, "list_models", return_value=["qwen3:1.7b"]), \
                patch.object(ollama, "_request_json", return_value=model_response) as request:
            result = ollama.recommend_settings(
                "Сделай темнее",
                "balanced",
                [{"id": "dark_theme"}],
                "en",
            )

        payload = request.call_args.args[1]
        self.assertEqual(payload["model"], "qwen3:1.7b")
        self.assertEqual(payload["format"], ollama.RESPONSE_FORMAT)
        self.assertFalse(payload["stream"])
        self.assertIn("briefly in English", payload["messages"][0]["content"])
        self.assertEqual(result["tweak_ids"], ["dark_theme"])

    def test_uninstalled_model_is_not_called(self):
        with patch.object(ollama, "list_models", return_value=["qwen3:0.6b"]), \
                patch.object(ollama, "_request_json") as request:
            with self.assertRaisesRegex(ollama.OllamaError, "ollama pull qwen3:1.7b"):
                ollama.recommend_settings(
                    "Измени тему",
                    "balanced",
                    [{"id": "dark_theme"}],
                )

        request.assert_not_called()

    def test_model_download_uses_a_profile_allowlist(self):
        with patch.object(ollama, "list_models") as list_models:
            with self.assertRaisesRegex(ValueError, "трёх доступных"):
                ollama.start_model_download("untrusted-model")

        list_models.assert_not_called()

    def test_model_download_stream_updates_progress_and_finishes(self):
        payload = (
            b'{"status":"pulling","completed":25,"total":100}\n'
            b'{"status":"success"}\n'
        )
        response = Mock()
        response.readline = BytesIO(payload).readline
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        opener = Mock()
        opener.open.return_value = response
        with patch.object(ollama, "build_opener", return_value=opener):
            ollama._pull_model("qwen3:1.7b")

        status = ollama.get_model_download_status()
        self.assertEqual(status["phase"], "completed")
        self.assertEqual(status["percent"], 100)
        self.assertEqual(status["model"], "qwen3:1.7b")

    def test_model_download_requires_server_success_confirmation(self):
        response = Mock()
        response.readline = BytesIO(b'{"status":"pulling"}\n').readline
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        opener = Mock()
        opener.open.return_value = response
        with patch.object(ollama, "build_opener", return_value=opener):
            ollama._pull_model("qwen3:0.6b")

        status = ollama.get_model_download_status()
        self.assertEqual(status["phase"], "error")
        self.assertIn("без подтверждения", status["error"])

    def test_ollama_installer_download_launches_the_saved_official_setup(self):
        response = Mock()
        response.read = BytesIO(b"setup").read
        response.headers = {"Content-Length": "5"}
        response.__enter__ = Mock(return_value=response)
        response.__exit__ = Mock(return_value=False)
        with tempfile.TemporaryDirectory() as app_data, patch.dict(
            os.environ,
            {"LOCALAPPDATA": app_data},
        ), patch.object(ollama, "urlopen", return_value=response), patch.object(
            ollama.subprocess,
            "Popen",
        ) as launch:
            ollama._download_ollama_installer()
            installer = Path(app_data) / "Configer" / "downloads" / "OllamaSetup.exe"
            self.assertEqual(installer.read_bytes(), b"setup")

        launch.assert_called_once()
        self.assertEqual(ollama.get_ollama_install_status()["phase"], "installer_started")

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
