import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from core import backup


class BackupTests(unittest.TestCase):
    def test_available_snapshots_excludes_reverted_plans_and_sorts_by_id(self):
        with tempfile.TemporaryDirectory() as directory:
            backup_dir = Path(directory)
            (backup_dir / "2027-01-01_10-00-00.json").write_text("{}", encoding="utf-8")
            (backup_dir / "2027-01-02_10-00-00.json").write_text("{}", encoding="utf-8")
            (backup_dir / "2027-01-01_10-00-00.reverted").write_text(
                "reverted\n",
                encoding="utf-8",
            )

            with patch("core.backup.BACKUP_DIR", backup_dir):
                self.assertEqual(
                    backup.list_available_snapshots(),
                    ["2027-01-02_10-00-00"],
                )

    def test_mark_reverted_requires_a_saved_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            backup_dir = Path(directory)
            with patch("core.backup.BACKUP_DIR", backup_dir):
                backup_dir.mkdir(exist_ok=True)
                (backup_dir / "plan.json").write_text("{}", encoding="utf-8")

                marker = backup.mark_reverted("plan")

                self.assertTrue(marker.is_file())
                self.assertEqual(backup.list_available_snapshots(), [])
