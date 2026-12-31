import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from main import SettingsApi


class SettingsApiTests(unittest.TestCase):
    def test_last_page_is_persisted_between_api_instances(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                SettingsApi(Mock()).save_last_page("rainmeter-skin")
                next_api = SettingsApi(Mock())

                self.assertEqual(next_api.get_last_page(), "rainmeter-skin")

    def test_last_page_defaults_to_welcome_and_rejects_unknown_pages(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                api = SettingsApi(Mock())

                self.assertEqual(api.get_last_page(), "welcome")
                with self.assertRaisesRegex(ValueError, "Неизвестная страница"):
                    api.save_last_page("not-a-page")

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

    def test_apply_settings_passes_validated_custom_values_to_runner(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        api.apply_settings(["text_scale"], custom_values={"text_scale": 150})

        runner.apply_plan.assert_called_once_with(
            ["text_scale"],
            {"text_scale": 150},
        )

    @patch("main.backup.save_snapshot")
    @patch("main.backup.load_snapshot", return_value={"entries": []})
    @patch("main.wallpaper.set_wallpaper")
    @patch("main.wallpaper.get_wallpaper", return_value="C:\\old.jpg")
    @patch("main.wallpaper.validate_wallpaper", return_value="C:\\new.png")
    def test_apply_settings_allows_wallpaper_without_registry_tweaks(
        self,
        validate_wallpaper,
        get_wallpaper,
        set_wallpaper,
        load_snapshot,
        save_snapshot,
    ):
        runner = Mock()
        runner.apply_plan.return_value = "wallpaper-only-plan"
        api = SettingsApi(runner)

        message = api.apply_settings([], "C:\\new.png")

        runner.apply_plan.assert_called_once_with([])
        set_wallpaper.assert_called_once_with("C:\\new.png")
        self.assertIn("wallpaper-only-plan", message)

    def test_apply_settings_accepts_a_selected_cursor_file(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        with tempfile.TemporaryDirectory() as directory:
            cursor_path = Path(directory) / "custom.cur"
            cursor_path.write_bytes(b"cursor")
            api.apply_settings(
                ["custom_cursor"],
                custom_values={"custom_cursor": str(cursor_path)},
            )

        self.assertEqual(
            runner.apply_plan.call_args.args,
            (["custom_cursor"], {"custom_cursor": str(cursor_path.resolve())}),
        )

    def test_apply_settings_requires_a_cursor_value(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "Выберите стандартный курсор"):
            api.apply_settings(["custom_cursor"])

        runner.apply_plan.assert_not_called()

    def test_apply_tweak_rejects_cursor_without_a_file_or_default_choice(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "Для курсора выберите"):
            api.apply_tweak("custom_cursor")

        runner.apply_plan.assert_not_called()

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
