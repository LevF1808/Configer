import tempfile
import unittest
from pathlib import Path

from core.wallpaper import validate_wallpaper


class WallpaperValidationTests(unittest.TestCase):
    def test_accepts_supported_image_file(self):
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "wallpaper.PNG"
            image.write_bytes(b"image")

            self.assertEqual(validate_wallpaper(image), str(image.resolve()))

    def test_rejects_missing_or_unsupported_file(self):
        with tempfile.TemporaryDirectory() as directory:
            unsupported = Path(directory) / "wallpaper.gif"
            unsupported.write_bytes(b"image")
            missing = Path(directory) / "missing.png"

            with self.assertRaisesRegex(ValueError, "формате"):
                validate_wallpaper(unsupported)
            with self.assertRaisesRegex(ValueError, "не найден"):
                validate_wallpaper(missing)


if __name__ == "__main__":
    unittest.main()
