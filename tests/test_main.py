import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import Mock, call, patch

from ai import ollama
from core import registry
from main import SettingsApi, load_runner, open_window


class SettingsApiTests(unittest.TestCase):
    def test_ai_models_are_local_and_offer_three_capability_levels(self):
        api = SettingsApi(load_runner())

        with patch("main.ollama.list_models", return_value=["qwen3:1.7b"]), patch(
            "main.ollama.ollama_installed",
            return_value=True,
        ):
            options = api.get_ai_options()

        self.assertTrue(options["available"])
        self.assertEqual(
            [profile["model"] for profile in options["profiles"]],
            ["qwen3:0.6b", "qwen3:1.7b", "qwen3:4b"],
        )
        self.assertEqual(options["installed_models"], ["qwen3:1.7b"])
        self.assertIn("size", options["profiles"][0])
        self.assertTrue(options["ollama_installed"])

    def test_ai_options_start_the_installed_ollama_service_after_connection_failure(self):
        api = SettingsApi(load_runner())
        with patch(
            "main.ollama.list_models",
            side_effect=[
                ollama.OllamaError("not running"),
                ["qwen3:0.6b"],
            ],
        ), patch("main.ollama.start_server", return_value=True) as start_server, patch(
            "main.ollama.ollama_installed",
            return_value=True,
        ):
            options = api.get_ai_options()

        start_server.assert_called_once_with()
        self.assertTrue(options["available"])
        self.assertTrue(options["ollama_installed"])
        self.assertEqual(options["installed_models"], ["qwen3:0.6b"])

    def test_ai_options_offer_installer_when_ollama_is_missing(self):
        api = SettingsApi(load_runner())
        with patch(
            "main.ollama.list_models",
            side_effect=ollama.OllamaError("not running"),
        ), patch("main.ollama.start_server", return_value=False), patch(
            "main.ollama.ollama_installed",
            return_value=False,
        ):
            options = api.get_ai_options()

        self.assertFalse(options["available"])
        self.assertFalse(options["ollama_installed"])
        self.assertIn("не найден", options["message"])

    def test_ai_recommendation_rejects_settings_outside_the_allowlist(self):
        api = SettingsApi(load_runner())

        with patch(
            "main.ollama.recommend_settings",
            return_value={
                "tweak_ids": ["custom_cursor"],
                "custom_values": {"custom_cursor": "C:\\bad.cur"},
                "summary": "Изменить курсор.",
            },
        ):
            with self.assertRaisesRegex(ValueError, "недоступную"):
                api.recommend_ai_settings("Поменяй курсор", "smart")

    def test_ai_recommendation_rejects_values_not_supported_by_configer(self):
        api = SettingsApi(load_runner())

        with patch(
            "main.ollama.recommend_settings",
            return_value={
                "tweak_ids": ["text_scale"],
                "custom_values": {"text_scale": 123},
                "summary": "Увеличить текст.",
            },
        ):
            with self.assertRaisesRegex(ValueError, "out of range"):
                api.recommend_ai_settings("Увеличь текст", "balanced")

    def test_ai_hides_and_rejects_windows_11_only_settings_on_windows_10(self):
        api = SettingsApi(load_runner())
        with patch.object(
            api,
            "get_windows_version",
            return_value={
                "name": "Windows 10",
                "build": 19045,
                "supports_windows_11_features": False,
            },
        ), patch(
            "main.ollama.recommend_settings",
            return_value={
                "tweak_ids": ["taskbar_alignment"],
                "custom_values": {"taskbar_alignment": 0},
                "summary": "Переместить панель задач влево.",
            },
        ) as recommend:
            with self.assertRaisesRegex(ValueError, "недоступную"):
                api.recommend_ai_settings("Панель задач слева", "balanced")

        available_ids = {
            setting["id"] for setting in recommend.call_args.args[2]
        }
        self.assertNotIn("taskbar_alignment", available_ids)

    def test_ai_recommendation_validates_custom_values_and_returns_preview(self):
        api = SettingsApi(load_runner())

        with patch(
            "main.ollama.recommend_settings",
            return_value={
                "tweak_ids": ["text_scale", "show_extensions"],
                "custom_values": {"text_scale": 125},
                "summary": "Увеличить текст и показывать расширения.",
            },
        ) as recommend:
            result = api.recommend_ai_settings(
                "Сделай текст крупнее",
                "balanced",
                "en",
            )

        prompt_settings = recommend.call_args.args[2]
        text_scale = next(
            setting for setting in prompt_settings if setting["id"] == "text_scale"
        )
        self.assertEqual(
            (text_scale["minimum"], text_scale["maximum"], text_scale["step"]),
            (100, 225, 5),
        )
        self.assertEqual(result["tweak_ids"], ["text_scale", "show_extensions"])
        self.assertEqual(result["changes"][0]["value"], "125")
        self.assertEqual(recommend.call_args.args[3], "en")

    def test_ai_apply_keeps_existing_live_settings_and_returns_summary(self):
        api = SettingsApi(load_runner())
        api._live_plans["text_scale"] = {
            "state": ("text_scale", 150),
            "plan_id": "existing-plan",
        }
        api._live_plan_order.append("text_scale")
        recommendation = {
            "tweak_ids": ["dark_theme"],
            "custom_values": {},
            "summary": "Включить тёмную тему.",
        }
        expected = {
            "plan_ids": ["existing-plan", "new-plan"],
            "message": "Применено",
        }

        with patch.object(api, "apply_live_settings", return_value=expected) as apply:
            result = api.apply_ai_recommendation(recommendation)

        apply.assert_called_once_with(
            ["text_scale", "dark_theme"],
            wallpaper_path=None,
            custom_values={"text_scale": 150},
        )
        self.assertIn("Кратко: Включить тёмную тему.", result["summary"])
        self.assertEqual(result["plan_ids"], ["existing-plan", "new-plan"])

    def test_ai_apply_returns_an_english_summary_when_requested(self):
        api = SettingsApi(load_runner())
        recommendation = {
            "tweak_ids": ["dark_theme"],
            "custom_values": {},
            "summary": "Enable dark mode.",
        }
        expected = {"plan_ids": ["new-plan"], "message": "Applied"}

        with patch.object(api, "apply_live_settings", return_value=expected):
            result = api.apply_ai_recommendation(recommendation, "en")

        self.assertEqual(result["summary"], "Settings changed. Summary: Enable dark mode.")

    def test_file_dialog_filters_follow_the_selected_language(self):
        api = SettingsApi(load_runner())
        api._window = Mock()
        api._window.create_file_dialog.return_value = None
        webview_stub = SimpleNamespace(FileDialog=SimpleNamespace(OPEN="open"))

        with patch.dict("sys.modules", {"webview": webview_stub}):
            api.choose_wallpaper("en")
            api._window.create_file_dialog.assert_called_with(
                "open",
                allow_multiple=False,
                file_types=("Images (*.bmp;*.jpg;*.jpeg;*.png)",),
            )
            api.choose_cursor("en")
            api._window.create_file_dialog.assert_called_with(
                "open",
                allow_multiple=False,
                file_types=("Cursor files (*.cur;*.ani)",),
            )

    def test_ai_apply_rejects_a_malicious_or_malformed_plan(self):
        api = SettingsApi(load_runner())

        with patch.object(api, "apply_live_settings") as apply:
            with self.assertRaisesRegex(ValueError, "недоступную"):
                api.apply_ai_recommendation({
                    "tweak_ids": ["wallpaper"],
                    "custom_values": {},
                    "summary": "Поменять обои.",
                })

        apply.assert_not_called()

    def test_windows_theme_uses_the_app_theme_setting(self):
        api = SettingsApi(Mock())

        with patch(
            "main.registry.read_value",
            return_value=(True, 0, registry.VALUE_TYPES["DWORD"]),
        ) as read_value:
            self.assertEqual(api.get_windows_theme(), "dark")

        read_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize",
            "AppsUseLightTheme",
        )

    def test_windows_theme_falls_back_to_system_theme_when_app_theme_is_missing(self):
        api = SettingsApi(Mock())

        with patch(
            "main.registry.read_value",
            side_effect=[
                (False, None, None),
                (True, 0, registry.VALUE_TYPES["DWORD"]),
            ],
        ):
            self.assertEqual(api.get_windows_theme(), "dark")

        with patch(
            "main.registry.read_value",
            return_value=(False, None, None),
        ):
            self.assertEqual(api.get_windows_theme(), "light")

    def test_windows_theme_rejects_invalid_registry_values(self):
        api = SettingsApi(Mock())

        with patch(
            "main.registry.read_value",
            return_value=(True, 2, registry.VALUE_TYPES["DWORD"]),
        ):
            with self.assertRaisesRegex(ValueError, "Недопустимое значение"):
                api.get_windows_theme()

    def test_auto_hdr_defaults_to_off_when_no_directx_setting_exists(self):
        api = SettingsApi(Mock())

        with patch(
            "main.registry.read_value",
            return_value=(False, None, None),
        ) as read_value:
            self.assertFalse(api.get_auto_hdr_enabled())

        read_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            "DirectXUserGlobalSettings",
            view=32,
        )

    def test_windows_version_detection_distinguishes_windows_10_and_11(self):
        api = SettingsApi(Mock())

        with patch(
            "main.sys.getwindowsversion",
            return_value=SimpleNamespace(major=10, minor=0, build=19045),
        ):
            self.assertEqual(
                api.get_windows_version(),
                {
                    "name": "Windows 10",
                    "build": 19045,
                    "supports_windows_11_features": False,
                },
            )

        with patch(
            "main.sys.getwindowsversion",
            return_value=SimpleNamespace(major=10, minor=0, build=22631),
        ):
            self.assertEqual(
                api.get_windows_version(),
                {
                    "name": "Windows 11",
                    "build": 22631,
                    "supports_windows_11_features": True,
                },
            )

    def test_rollback_uses_the_most_recent_available_snapshot(self):
        runner = Mock()
        api = SettingsApi(runner)

        with patch(
            "main.backup.list_available_snapshots",
            return_value=["2026-12-30_10-00-00", "2026-12-31_12-00-00"],
        ):
            self.assertEqual(
                api.get_latest_rollback_plan(),
                "2026-12-31_12-00-00",
            )
            result = api.revert_latest_settings()

        runner.revert_plan.assert_called_once_with("2026-12-31_12-00-00")
        self.assertIn("2026-12-31_12-00-00", result)

    def test_rollback_without_available_snapshots_is_rejected(self):
        api = SettingsApi(Mock())

        with patch("main.backup.list_available_snapshots", return_value=[]):
            with self.assertRaisesRegex(ValueError, "Нет доступных резервных копий"):
                api.revert_latest_settings()

    def test_auto_hdr_registry_access_uses_32_bit_view(self):
        with patch("core.registry.winreg.OpenKey") as open_key, \
                patch(
                    "core.registry.winreg.QueryValueEx",
                    return_value=("AutoHDREnable=1;", registry.VALUE_TYPES["SZ"]),
                ):
            self.assertEqual(
                registry.read_value(
                    "HKCU",
                    "Software\\Microsoft\\DirectX\\UserGpuPreferences",
                    "DirectXUserGlobalSettings",
                    view=32,
                ),
                (True, "AutoHDREnable=1;", registry.VALUE_TYPES["SZ"]),
            )

        open_key.assert_called_once_with(
            registry.HIVES["HKCU"],
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            0,
            registry.winreg.KEY_READ | registry.winreg.KEY_WOW64_32KEY,
        )

    def test_auto_hdr_reads_and_merges_directx_flags(self):
        settings = (
            "HighPerfAdapter=adapter;AutoHDREnable=0;"
            "SwapEffectUpgradeEnable=0;KeepThis=unchanged;"
        )
        enabled_settings = (
            "HighPerfAdapter=adapter;AutoHDREnable=1;"
            "SwapEffectUpgradeEnable=1;KeepThis=unchanged;"
        )
        api = SettingsApi(Mock())

        with patch(
            "main.registry.read_value",
            return_value=(True, settings, registry.VALUE_TYPES["SZ"]),
        ):
            self.assertFalse(api.get_auto_hdr_enabled())

        with patch(
            "main.registry.read_value",
            return_value=(True, enabled_settings, registry.VALUE_TYPES["SZ"]),
        ):
            self.assertTrue(api.get_auto_hdr_enabled())

        self.assertEqual(
            api._with_auto_hdr_enabled(settings, True),
            "HighPerfAdapter=adapter;AutoHDREnable=1;"
            "SwapEffectUpgradeEnable=1;KeepThis=unchanged;",
        )
        self.assertEqual(
            api._with_auto_hdr_enabled(enabled_settings, False),
            "HighPerfAdapter=adapter;AutoHDREnable=0;"
            "SwapEffectUpgradeEnable=1;KeepThis=unchanged;",
        )

    def test_apply_settings_merges_auto_hdr_without_discarding_other_flags(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)
        settings = "HighPerfAdapter=adapter;AutoHDREnable=0;KeepThis=1;"

        with patch(
            "main.registry.read_value",
            return_value=(True, settings, registry.VALUE_TYPES["SZ"]),
        ) as read_value:
            api.apply_settings(
                ["auto_hdr"],
                custom_values={"auto_hdr": True},
            )

        read_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            "DirectXUserGlobalSettings",
            view=32,
        )
        runner.apply_plan.assert_called_once_with(
            ["auto_hdr"],
            {
                "auto_hdr": (
                    "HighPerfAdapter=adapter;AutoHDREnable=1;"
                    "KeepThis=1;SwapEffectUpgradeEnable=1;"
                )
            },
        )

    def test_apply_settings_rejects_non_boolean_auto_hdr_values(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "переключателя"):
            api.apply_settings(
                ["auto_hdr"],
                custom_values={"auto_hdr": "1"},
            )

        runner.apply_plan.assert_not_called()

    def test_last_page_is_persisted_between_api_instances(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                SettingsApi(Mock()).save_last_page("rainmeter-skin")
                next_api = SettingsApi(Mock())

                self.assertEqual(next_api.get_last_page(), "rainmeter-skin")

    def test_new_wizard_pages_can_be_restored(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                api = SettingsApi(Mock())

                for page in ("explorer-quick-access", "sound-settings"):
                    api.save_last_page(page)
                    self.assertEqual(api.get_last_page(), page)

    def test_open_external_page_launches_windows_sound_settings(self):
        api = SettingsApi(Mock())

        with patch("main.os.startfile") as startfile:
            result = api.open_external_page("sound-settings")

        startfile.assert_called_once_with("ms-settings:sound")
        self.assertEqual(result, "Настройки Windows открыты")

    def test_live_settings_replaces_the_previous_live_plan(self):
        runner = Mock()
        api = SettingsApi(runner)

        with patch("main.backup.list_available_snapshots", return_value=[]), patch.object(
            api,
            "_apply_settings_with_plan",
            side_effect=[
                ("Тема применена", "live-plan-1"),
                ("Тема применена", "live-plan-2"),
            ],
        ) as apply_settings:
            first = api.apply_live_settings(["dark_theme"])
            second = api.apply_live_settings(["light_theme"])

        runner.revert_plan.assert_called_once_with("live-plan-1")
        self.assertEqual(
            apply_settings.call_args_list[0].args,
            (["dark_theme"], None, None),
        )
        self.assertEqual(
            apply_settings.call_args_list[1].args,
            (["light_theme"], None, None),
        )
        self.assertEqual(first["plan_ids"], ["live-plan-1"])
        self.assertEqual(second["plan_ids"], ["live-plan-2"])
        self.assertEqual(api.get_live_plan_ids(), ["live-plan-2"])

    def test_live_settings_keeps_unchanged_plans_when_other_settings_change(self):
        runner = Mock()
        api = SettingsApi(runner)

        with patch("main.backup.list_available_snapshots", return_value=[]), patch.object(
            api,
            "_apply_settings_with_plan",
            side_effect=[
                ("Тема применена", "theme-plan"),
                ("Размер текста применён", "text-plan"),
            ],
        ) as apply_settings:
            api.apply_live_settings(["dark_theme"])
            result = api.apply_live_settings(
                ["dark_theme", "text_scale"],
                custom_values={"text_scale": 150},
            )
            remaining = api.apply_live_settings(
                ["text_scale"],
                custom_values={"text_scale": 150},
            )

        runner.revert_plan.assert_called_once_with("theme-plan")
        apply_settings.assert_has_calls([
            call(["dark_theme"], None, None),
            call(["text_scale"], None, {"text_scale": 150}),
        ])
        self.assertEqual(result["plan_ids"], ["theme-plan", "text-plan"])
        self.assertEqual(remaining["plan_ids"], ["text-plan"])
        self.assertEqual(api.get_live_plan_ids(), ["text-plan"])

    def test_live_settings_reset_restores_the_starting_configuration(self):
        runner = Mock()
        api = SettingsApi(runner)

        with patch("main.backup.list_available_snapshots", return_value=[]), patch.object(
            api,
            "_apply_settings_with_plan",
            return_value=("Тема применена", "live-plan"),
        ):
            api.apply_live_settings(["dark_theme"])
            result = api.apply_live_settings([])

        runner.revert_plan.assert_called_once_with("live-plan")
        self.assertEqual(result["plan_ids"], [])
        self.assertEqual(api.get_live_plan_ids(), [])

    def test_live_plan_is_kept_for_rollback_when_shell_refresh_fails(self):
        runner = Mock()
        api = SettingsApi(runner)

        with patch(
            "main.backup.list_available_snapshots",
            side_effect=[[], ["live-plan"]],
        ), patch.object(
            api,
            "_apply_settings_with_plan",
            side_effect=RuntimeError("Настройки применены, резервная копия: live-plan"),
        ):
            with self.assertRaisesRegex(RuntimeError, "Настройки применены"):
                api.apply_live_settings(["dark_theme"])

        self.assertEqual(api.get_live_plan_ids(), ["live-plan"])

    def test_last_page_defaults_to_welcome_and_rejects_unknown_pages(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                api = SettingsApi(Mock())

                self.assertEqual(api.get_last_page(), "welcome")
                with self.assertRaisesRegex(ValueError, "Неизвестная страница"):
                    api.save_last_page("not-a-page")

    def test_removed_windows_language_page_restores_to_accent_color(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                path = SettingsApi(Mock())._progress_file()
                path.parent.mkdir(parents=True)
                path.write_text(
                    '{"last_page":"windows-language"}',
                    encoding="utf-8",
                )

                self.assertEqual(SettingsApi(Mock()).get_last_page(), "accent-color")

    def test_removed_cursor_download_page_restores_to_cursor_settings(self):
        with tempfile.TemporaryDirectory() as directory:
            with patch.dict("os.environ", {"APPDATA": directory}):
                path = SettingsApi(Mock())._progress_file()
                path.parent.mkdir(parents=True)
                path.write_text(
                    '{"last_page":"cursor-download"}',
                    encoding="utf-8",
                )

                self.assertEqual(SettingsApi(Mock()).get_last_page(), "cursor")

    def test_native_window_handle_is_private_for_pywebview_bridge(self):
        api = SettingsApi(Mock())

        self.assertNotIn("window", vars(api))
        self.assertIsNone(api._window)

    def test_open_window_allows_native_edge_resizing(self):
        webview = Mock()
        window = Mock()
        webview.create_window.return_value = window
        with patch.dict("sys.modules", {"webview": webview}):
            open_window(Mock())

        options = webview.create_window.call_args.kwargs
        self.assertTrue(options["resizable"])
        self.assertEqual(options["height"], 950)
        self.assertEqual(options["min_size"], (800, 660))
        webview.start.assert_called_once()

    def test_apply_tweak_calls_runner_and_returns_backup_id(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        message = api.apply_tweak("dark_theme")

        runner.apply_plan.assert_called_once_with(["dark_theme"])
        self.assertIn("test-plan", message)

    def test_apply_tweak_requires_an_explicit_auto_hdr_state(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "Auto HDR"):
            api.apply_tweak("auto_hdr")

        runner.apply_plan.assert_not_called()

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

    def test_apply_settings_backs_up_and_applies_quick_access_folders(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)
        snapshot = {"entries": []}

        with patch(
            "main.explorer.get_pinned_folder_ids",
            return_value=["desktop"],
        ), patch("main.explorer.set_pinned_folder_ids") as set_pinned, patch(
            "main.backup.load_snapshot",
            return_value=snapshot,
        ), patch("main.backup.save_snapshot") as save_snapshot:
            api.apply_settings(
                ["explorer_quick_access"],
                custom_values={"explorer_quick_access": ["downloads"]},
            )

        runner.apply_plan.assert_called_once_with([])
        set_pinned.assert_called_once_with(["downloads"])
        save_snapshot.assert_called_once_with(
            "test-plan",
            [
                {
                    "type": "explorer_quick_access",
                    "folder_ids": ["desktop"],
                }
            ],
        )

    def test_apply_settings_rejects_unknown_quick_access_folders(self):
        runner = Mock()
        api = SettingsApi(runner)

        with self.assertRaisesRegex(ValueError, "неверный список"):
            api.apply_settings(
                ["explorer_quick_access"],
                custom_values={"explorer_quick_access": ["not-a-folder"]},
            )

        runner.apply_plan.assert_not_called()

    def test_apply_settings_rolls_back_if_quick_access_pinning_fails(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)

        with patch(
            "main.explorer.get_pinned_folder_ids",
            return_value=["desktop"],
        ), patch(
            "main.explorer.set_pinned_folder_ids",
            side_effect=OSError("pin failed"),
        ), patch(
            "main.backup.load_snapshot",
            return_value={"entries": []},
        ), patch("main.backup.save_snapshot"):
            with self.assertRaisesRegex(OSError, "pin failed"):
                api.apply_settings(
                    ["explorer_quick_access"],
                    custom_values={"explorer_quick_access": ["downloads"]},
                )

        runner.revert_plan.assert_called_once_with("test-plan")

    def test_apply_settings_accepts_mouse_and_start_menu_controls(self):
        runner = Mock()
        runner.apply_plan.return_value = "test-plan"
        api = SettingsApi(runner)
        tweak_ids = [
            "mouse_primary_button",
            "mouse_wheel_lines",
            "start_recent_items",
            "start_track_apps",
            "start_layout",
        ]
        values = {
            "mouse_primary_button": "1",
            "mouse_wheel_lines": "5",
            "start_recent_items": 0,
            "start_track_apps": 0,
            "start_layout": 1,
        }

        api.apply_settings(tweak_ids, custom_values=values)

        runner.apply_plan.assert_called_once_with(tweak_ids, values)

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
