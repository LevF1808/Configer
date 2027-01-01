import tempfile
import unittest
import json
from datetime import datetime as DateTime
from pathlib import Path
from unittest.mock import call, patch

from core.runner import Runner
from core.shell_refresh import refresh_shell


def make_tweak(tweak_id, **metadata):
    return {
        "id": tweak_id,
        "title": tweak_id,
        "hive": "HKCU",
        "path": "Software\\Test",
        "name": tweak_id,
        "value_type": "DWORD",
        "value": 1,
        **metadata,
    }


class RunnerDependencyTests(unittest.TestCase):
    def test_dark_theme_selects_both_app_and_system_preferences(self):
        catalog_path = Path(__file__).parents[1] / "catalog" / "tweaks.json"
        tweaks = json.loads(catalog_path.read_text(encoding="utf-8"))
        runner = Runner({tweak["id"]: tweak for tweak in tweaks})

        self.assertEqual(
            runner.resolve_plan(["dark_theme"]),
            ["dark_system_theme", "dark_theme"],
        )

    def test_light_theme_selects_both_app_and_system_preferences(self):
        catalog_path = Path(__file__).parents[1] / "catalog" / "tweaks.json"
        tweaks = json.loads(catalog_path.read_text(encoding="utf-8"))
        runner = Runner({tweak["id"]: tweak for tweak in tweaks})

        self.assertEqual(
            runner.resolve_plan(["light_theme"]),
            ["light_system_theme", "light_theme"],
        )

    def test_selected_system_functions_are_resolved(self):
        catalog_path = Path(__file__).parents[1] / "catalog" / "tweaks.json"
        tweaks = json.loads(catalog_path.read_text(encoding="utf-8"))
        runner = Runner({tweak["id"]: tweak for tweak in tweaks})

        self.assertEqual(
            runner.resolve_plan([
                "show_hidden_files",
                "clipboard_history",
                "explorer_this_pc",
            ]),
            ["show_hidden_files", "clipboard_history", "explorer_this_pc"],
        )

    def test_graph_and_plan_include_dependencies_before_dependents(self):
        runner = Runner({
            "base": make_tweak("base", group="system"),
            "feature": make_tweak("feature", group="system", requires=["base"]),
        })

        self.assertEqual(runner.resolve_plan(["feature"]), ["base", "feature"])
        self.assertEqual(
            runner.dependency_graph()["requires"],
            [{"from": "feature", "to": "base"}],
        )

    def test_conflicts_abort_before_registry_writes(self):
        runner = Runner({
            "first": make_tweak("first", conflicts_with=["second"]),
            "second": make_tweak("second"),
        })

        with patch("core.runner.registry.write_value") as write_value:
            with self.assertRaisesRegex(ValueError, "conflict"):
                runner.apply_plan(["first", "second"])

        write_value.assert_not_called()

    def test_catalog_rejects_dependency_cycles(self):
        with self.assertRaisesRegex(ValueError, "cycle"):
            Runner({
                "first": make_tweak("first", requires=["second"]),
                "second": make_tweak("second", requires=["first"]),
            })

    def test_revert_restores_saved_wallpaper(self):
        runner = Runner({})

        with patch(
            "core.runner.backup.load_snapshot",
            return_value={
                "entries": [{"type": "wallpaper", "old_path": "C:\\old.jpg"}]
            },
        ), patch("core.wallpaper.set_wallpaper") as set_wallpaper, \
                patch("core.runner.shell_refresh.refresh_shell"), \
                patch("core.runner.backup.mark_reverted"):
            runner.revert_plan("wallpaper-plan")

        set_wallpaper.assert_called_once_with("C:\\old.jpg")

    def test_revert_restores_saved_quick_access_folders(self):
        runner = Runner({})

        with patch(
            "core.runner.backup.load_snapshot",
            return_value={
                "entries": [
                    {
                        "type": "explorer_quick_access",
                        "folder_ids": ["desktop", "downloads"],
                    }
                ]
            },
        ), patch("core.explorer.set_pinned_folder_ids") as set_pinned, \
                patch("core.runner.shell_refresh.refresh_shell"), \
                patch("core.runner.backup.mark_reverted"):
            runner.revert_plan("quick-access-plan")

        set_pinned.assert_called_once_with(["desktop", "downloads"])

    def test_apply_plan_saves_backup_before_registry_writes(self):
        tweak = make_tweak("first")
        runner = Runner({"first": tweak})
        events = []

        with patch(
            "core.runner.registry.read_value",
            return_value=(True, 0, 4),
        ), patch(
            "core.runner.registry.write_value",
            side_effect=lambda *args: events.append("registry"),
        ), patch(
            "core.runner.backup.save_snapshot",
            side_effect=lambda *args: events.append("backup"),
        ), patch("core.runner.shell_refresh.refresh_shell"):
            runner.apply_plan(["first"])

        self.assertEqual(events, ["backup", "registry"])

    def test_apply_plan_does_not_write_when_backup_creation_fails(self):
        runner = Runner({"first": make_tweak("first")})

        with patch(
            "core.runner.registry.read_value",
            return_value=(False, None, None),
        ), patch(
            "core.runner.backup.save_snapshot",
            side_effect=OSError("backup failed"),
        ), patch("core.runner.registry.write_value") as write_value:
            with self.assertRaisesRegex(OSError, "backup failed"):
                runner.apply_plan(["first"])

        write_value.assert_not_called()

    def test_apply_plan_restores_prior_values_when_a_registry_write_fails(self):
        tweaks = {
            "first": make_tweak("first"),
            "second": make_tweak("second"),
        }
        runner = Runner(tweaks)

        with patch(
            "core.runner.registry.read_value",
            side_effect=[(True, 10, 4), (True, 20, 4)],
        ), patch(
            "core.runner.registry.write_value",
            side_effect=[None, OSError("write failed"), None, None],
        ) as write_value, patch(
            "core.runner.backup.save_snapshot"
        ) as save_snapshot, patch(
            "core.runner.backup.mark_reverted"
        ) as mark_reverted, patch(
            "core.runner.shell_refresh.refresh_shell"
        ) as refresh:
            with self.assertRaisesRegex(OSError, "write failed"):
                runner.apply_plan(["first", "second"])

        self.assertEqual(write_value.call_count, 4)
        self.assertEqual(write_value.call_args_list[-2].args[-2:], ("DWORD", 20))
        self.assertEqual(write_value.call_args_list[-1].args[-2:], ("DWORD", 10))
        save_snapshot.assert_called_once()
        mark_reverted.assert_called_once()
        refresh.assert_not_called()

    def test_apply_plan_reports_saved_backup_when_shell_refresh_fails(self):
        runner = Runner({"first": make_tweak("first")})

        with patch(
            "core.runner.registry.read_value",
            return_value=(False, None, None),
        ), patch("core.runner.registry.write_value"), patch(
            "core.runner.backup.save_snapshot"
        ) as save_snapshot, patch(
            "core.runner.shell_refresh.refresh_shell",
            side_effect=OSError("refresh failed"),
        ):
            with self.assertRaisesRegex(
                RuntimeError,
                "Настройки применены, но не удалось обновить оболочку Windows",
            ) as error:
                runner.apply_plan(["first"])

        self.assertIn(save_snapshot.call_args.args[0], str(error.exception))

    def test_plan_ids_do_not_overwrite_backups_created_in_the_same_microsecond(self):
        with tempfile.TemporaryDirectory() as directory, patch(
            "core.runner.backup.BACKUP_DIR",
            Path(directory),
        ), patch("core.runner.datetime") as mocked_datetime, patch(
            "core.runner.shell_refresh.refresh_shell"
        ):
            mocked_datetime.now.return_value = DateTime(2027, 1, 1, 12, 0, 0, 1)
            runner = Runner({})

            first = runner.apply_plan([])
            second = runner.apply_plan([])

            self.assertNotEqual(first, second)
            self.assertTrue((Path(directory) / f"{first}.json").is_file())
            self.assertTrue((Path(directory) / f"{second}.json").is_file())


class RunnerRefreshTests(unittest.TestCase):
    def test_refreshes_only_values_that_changed(self):
        explorer = make_tweak(
            "explorer",
            refresh={"setting": "ShellState", "restart_explorer": True},
        )
        runner = Runner({"explorer": explorer})

        with patch("core.runner.registry.read_value", return_value=(True, 1, 4)), \
                patch("core.runner.registry.write_value") as write_value, \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            runner.apply_plan(["explorer"])

        write_value.assert_called_once()
        refresh.assert_called_once_with([])

    def test_refreshes_when_registry_type_changed(self):
        explorer = make_tweak(
            "explorer",
            refresh={"setting": "ShellState", "restart_explorer": True},
        )
        runner = Runner({"explorer": explorer})

        with patch("core.runner.registry.read_value", return_value=(True, 1, 1)), \
                patch("core.runner.registry.write_value"), \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            runner.apply_plan(["explorer"])

        refresh.assert_called_once_with([explorer])

    def test_refreshes_changed_tweak_after_apply(self):
        explorer = make_tweak(
            "explorer",
            refresh={"setting": "ShellState", "restart_explorer": True},
        )
        runner = Runner({"explorer": explorer})

        with patch("core.runner.registry.read_value", return_value=(False, None, None)), \
                patch("core.runner.registry.write_value"), \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            runner.apply_plan(["explorer"])

        refresh.assert_called_once_with([explorer])


class RunnerCustomizationTests(unittest.TestCase):
    def setUp(self):
        catalog_path = Path(__file__).parents[1] / "catalog" / "tweaks.json"
        tweaks = json.loads(catalog_path.read_text(encoding="utf-8"))
        self.runner = Runner({tweak["id"]: tweak for tweak in tweaks})

    def test_custom_values_are_written_and_included_in_the_refresh(self):
        tweak = self.runner.tweaks_by_id["text_scale"]
        with patch("core.runner.registry.read_value", return_value=(False, None, None)), \
                patch("core.runner.registry.write_value") as write_value, \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            self.runner.apply_plan(["text_scale"], {"text_scale": 150})

        write_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\Accessibility",
            "TextScaleFactor",
            "DWORD",
            150,
        )
        refresh.assert_called_once_with([tweak])

    def test_accent_color_custom_value_is_written_as_a_registry_dword(self):
        accent_color = 0xFF3366CC

        with patch("core.runner.registry.read_value", return_value=(False, None, None)), \
                patch("core.runner.registry.write_value") as write_value, \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            self.runner.apply_plan(["accent_color"], {"accent_color": accent_color})

        write_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\Windows\\DWM",
            "AccentColor",
            "DWORD",
            accent_color,
        )
        refresh.assert_called_once_with([self.runner.tweaks_by_id["accent_color"]])

    def test_mouse_and_start_menu_choices_write_supported_registry_values(self):
        ids = [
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

        with patch("core.runner.registry.read_value", return_value=(False, None, None)), \
                patch("core.runner.registry.write_value") as write_value, \
                patch("core.runner.backup.save_snapshot"), \
                patch("core.runner.shell_refresh.refresh_shell") as refresh:
            self.runner.apply_plan(ids, values)

        write_value.assert_has_calls([
            call("HKCU", "Control Panel\\Mouse", "SwapMouseButtons", "SZ", "1"),
            call("HKCU", "Control Panel\\Desktop", "WheelScrollLines", "SZ", "5"),
            call(
                "HKCU",
                "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced",
                "Start_TrackDocs",
                "DWORD",
                0,
            ),
            call(
                "HKCU",
                "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced",
                "Start_TrackProgs",
                "DWORD",
                0,
            ),
            call(
                "HKCU",
                "Software\\Microsoft\\Windows\\CurrentVersion\\Explorer\\Advanced",
                "Start_Layout",
                "DWORD",
                1,
            ),
        ])
        refresh.assert_called_once_with([
            self.runner.tweaks_by_id[tweak_id] for tweak_id in ids
        ])

    def test_custom_values_reject_invalid_or_unselected_values_before_writing(self):
        with patch("core.runner.registry.write_value") as write_value:
            with self.assertRaisesRegex(ValueError, "out of range"):
                self.runner.apply_plan(["text_scale"], {"text_scale": 151})
            with self.assertRaisesRegex(ValueError, "unselected tweak"):
                self.runner.apply_plan(
                    ["text_scale"],
                    {"cursor_size": 5},
                )

        write_value.assert_not_called()

    def test_mouse_wheel_rejects_unavailable_line_counts(self):
        with patch("core.runner.registry.write_value") as write_value:
            with self.assertRaisesRegex(ValueError, "Invalid value"):
                self.runner.apply_plan(
                    ["mouse_wheel_lines"],
                    {"mouse_wheel_lines": "2"},
                )

        write_value.assert_not_called()

    def test_auto_hdr_uses_and_backups_the_32_bit_registry_view(self):
        tweak = self.runner.tweaks_by_id["auto_hdr"]
        value = "AutoHDREnable=1;SwapEffectUpgradeEnable=1;"

        with patch("core.runner.registry.read_value", return_value=(False, None, None)), \
                patch("core.runner.registry.write_value") as write_value, \
                patch("core.runner.backup.save_snapshot") as save_snapshot, \
                patch("core.runner.shell_refresh.refresh_shell"):
            self.runner.apply_plan(["auto_hdr"], {"auto_hdr": value})

        write_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            "DirectXUserGlobalSettings",
            "SZ",
            value,
            view=32,
        )
        entries = save_snapshot.call_args.args[1]
        self.assertEqual(entries[0]["registry_view"], 32)
        self.assertEqual(entries[0]["old_value"], None)
        self.assertEqual(tweak["registry_view"], 32)

        with patch(
            "core.runner.backup.load_snapshot",
            return_value={"entries": entries},
        ), patch(
            "core.runner.registry.read_value",
            return_value=(True, value, 1),
        ), patch("core.runner.registry.delete_value") as delete_value, \
                patch("core.runner.shell_refresh.refresh_shell"), \
                patch("core.runner.backup.mark_reverted"):
            self.runner.revert_plan("auto-hdr-plan")

        delete_value.assert_called_once_with(
            "HKCU",
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            "DirectXUserGlobalSettings",
            view=32,
        )


class ShellRefreshTests(unittest.TestCase):
    def test_reloads_cursor_scheme_when_requested(self):
        tweak = {
            "refresh": {
                "setting": "Control Panel\\Cursors",
                "reload_cursors": True,
            }
        }
        with patch("core.shell_refresh._broadcast_setting_change"), \
                patch("core.shell_refresh._reload_cursors") as reload_cursors:
            refresh_shell([tweak])

        reload_cursors.assert_called_once_with()

    def test_settings_in_catalog_do_not_restart_explorer(self):
        catalog_path = Path(__file__).parents[1] / "catalog" / "tweaks.json"
        tweaks = json.loads(catalog_path.read_text(encoding="utf-8"))
        changed_tweaks = [
            tweak
            for tweak in tweaks
            if tweak["id"] in {
                "dark_system_theme",
                "dark_theme",
                "show_extensions",
                "show_hidden_files",
                "clipboard_history",
                "explorer_this_pc",
                "taskbar_alignment",
            }
        ]

        with patch("core.shell_refresh._broadcast_setting_change"), \
                patch("core.shell_refresh._restart_explorer") as restart:
            refresh_shell(changed_tweaks)

        restart.assert_not_called()

    def test_broadcast_uses_timeout_and_abort_if_hung(self):
        from core.shell_refresh import (
            HWND_BROADCAST,
            SMTO_ABORTIFHUNG,
            WM_SETTINGCHANGE,
            _broadcast_setting_change,
        )

        with patch("ctypes.WinDLL") as load_library:
            send_message = load_library.return_value.SendMessageTimeoutW
            send_message.return_value = 1
            _broadcast_setting_change("ShellState")

        load_library.assert_called_once_with("user32", use_last_error=True)
        args = send_message.call_args.args
        self.assertEqual(args[:6], (
            HWND_BROADCAST,
            WM_SETTINGCHANGE,
            0,
            "ShellState",
            SMTO_ABORTIFHUNG,
            5000,
        ))

    def test_broadcasts_each_setting_once_then_restarts_if_requested(self):
        tweaks = [
            {"refresh": {"setting": "ShellState", "restart_explorer": True}},
            {"refresh": {"setting": "ImmersiveColorSet"}},
            {"refresh": {"setting": "ShellState"}},
        ]

        with patch("core.shell_refresh._broadcast_setting_change") as broadcast, \
                patch("core.shell_refresh._restart_explorer") as restart:
            refresh_shell(tweaks)

        self.assertEqual(
            [call.args[0] for call in broadcast.call_args_list],
            ["ImmersiveColorSet", "ShellState"],
        )
        restart.assert_called_once_with()


if __name__ == "__main__":
    unittest.main()
