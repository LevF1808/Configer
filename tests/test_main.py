import unittest
from unittest.mock import Mock, patch

from main import SettingsApi


class SettingsApiTests(unittest.TestCase):
    def test_native_window_handle_is_private_for_pywebview_bridge(self):
        api = SettingsApi(Mock())

        self.assertNotIn("window", vars(api))
        self.assertIsNone(api._window)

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

    @patch("main.backup.save_snapshot")
    @patch("main.backup.load_snapshot", return_value={"entries": []})
    @patch("main.wallpaper.set_wallpaper")
    @patch("main.wallpaper.get_wallpaper", return_value="C:\\old.jpg")
    @patch("main.wallpaper.validate_wallpaper", return_value="C:\\new.png")
    def test_apply_settings_backs_up_selected_wallpaper(
        self,
        validate_wallpaper,
        get_wallpaper,
        set_wallpaper,
        load_snapshot,
        save_snapshot,
    ):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        message = api.apply_settings(["light_theme"], "C:\\new.png")

        set_wallpaper.assert_called_once_with("C:\\new.png")
        save_snapshot.assert_called_once_with(
            "test-plan",
            [{"type": "wallpaper", "old_path": "C:\\old.jpg"}],
        )
        self.assertIn("включая прежние обои", message)

    @patch("main.wallpaper.set_wallpaper", side_effect=OSError("wallpaper error"))
    @patch("main.wallpaper.get_wallpaper", return_value="C:\\old.jpg")
    @patch("main.wallpaper.validate_wallpaper", return_value="C:\\new.png")
    def test_apply_settings_reverts_registry_when_wallpaper_fails(
        self,
        validate_wallpaper,
        get_wallpaper,
        set_wallpaper,
    ):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        with self.assertRaisesRegex(OSError, "wallpaper error"):
            api.apply_settings(["light_theme"], "C:\\new.png")

        runner.revert_plan.assert_called_once_with("test-plan")


if __name__ == "__main__":
    unittest.main()
