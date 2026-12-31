import unittest
from unittest.mock import Mock

from main import SettingsApi


class SettingsApiTests(unittest.TestCase):
    def test_apply_tweak_calls_runner_and_returns_backup_id(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        message = api.apply_tweak("dark_theme")

        runner.apply_plan.assert_called_once_with(["dark_theme"])
        self.assertIn("test-plan", message)

    def test_rejects_unknown_tweak(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "Неизвестная настройка"):
            api.apply_tweak("unknown")

        runner.apply_plan.assert_not_called()

    def test_apply_settings_applies_selected_tweaks_together(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        message = api.apply_settings(["light_theme", "show_extensions"])

        runner.apply_plan.assert_called_once_with(["light_theme", "show_extensions"])
        self.assertIn("test-plan", message)

    def test_apply_settings_rejects_unknown_tweak_before_applying(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "Неизвестная настройка"):
            api.apply_settings(["unknown"])

        runner.apply_plan.assert_not_called()


if __name__ == "__main__":
    unittest.main()
