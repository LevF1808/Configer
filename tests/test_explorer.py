import unittest
from unittest.mock import patch

from core.explorer import (
    get_pinned_folder_ids,
    set_pinned_folder_ids,
    validate_folder_ids,
)


class ExplorerQuickAccessTests(unittest.TestCase):
    def test_folder_ids_are_validated_and_keep_the_user_order(self):
        self.assertEqual(
            validate_folder_ids(["downloads", "desktop"]),
            ["downloads", "desktop"],
        )

    def test_folder_ids_reject_unknown_entries_and_duplicates(self):
        for folder_ids in (["unknown"], ["desktop", "desktop"], "desktop", [1]):
            with self.subTest(folder_ids=folder_ids):
                with self.assertRaisesRegex(ValueError, "неверный список"):
                    validate_folder_ids(folder_ids)

    def test_reads_pinned_folder_ids_from_the_shell_response(self):
        with patch(
            "core.explorer._run_powershell",
            return_value='["desktop","downloads"]',
        ):
            self.assertEqual(
                get_pinned_folder_ids(),
                ["desktop", "downloads"],
            )

    def test_applies_only_validated_folder_ids(self):
        with patch(
            "core.explorer._run_powershell",
            return_value='["downloads"]',
        ) as run_powershell:
            set_pinned_folder_ids(["downloads"])

        script = run_powershell.call_args.args[0]
        self.assertIn("$desiredIds = @('downloads')", script)
        self.assertNotIn("__DESIRED_IDS__", script)

    def test_allows_clearing_managed_folder_pins(self):
        with patch(
            "core.explorer._run_powershell",
            return_value="[]",
        ) as run_powershell:
            set_pinned_folder_ids([])

        self.assertIn("$desiredIds = @()", run_powershell.call_args.args[0])

    def test_rejects_shell_response_that_does_not_match_requested_folders(self):
        with patch(
            "core.explorer._run_powershell",
            return_value='["desktop"]',
        ):
            with self.assertRaisesRegex(OSError, "не применила"):
                set_pinned_folder_ids(["downloads"])


if __name__ == "__main__":
    unittest.main()
