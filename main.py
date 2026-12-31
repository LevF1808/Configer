import argparse
import json
import webbrowser
from pathlib import Path

from core import backup, wallpaper
from core.runner import Runner

PROJECT_DIR = Path(__file__).resolve().parent


def load_runner():
    tweaks = json.loads(
        (PROJECT_DIR / "catalog" / "tweaks.json").read_text(encoding="utf-8")
    )
    return Runner({t["id"]: t for t in tweaks})


class SettingsApi:
    def __init__(self, runner):
        self.runner = runner
        self.titles = {
            "dark_theme": "Тема",
            "light_theme": "Тема",
            "show_extensions": "Расширения файлов",
            "show_hidden_files": "Скрытые файлы",
            "clipboard_history": "История буфера обмена",
            "explorer_this_pc": "Раздел запуска проводника",
        }
        self._window = None

    def apply_tweak(self, tweak_id):
        if tweak_id not in self.titles:
            raise ValueError(f"Неизвестная настройка: {tweak_id}")
        plan_id = self.runner.apply_plan([tweak_id])
        return f"{self.titles[tweak_id]} применена. Резервная копия: {plan_id}"

    def apply_settings(self, tweak_ids, wallpaper_path=None):
        if not isinstance(tweak_ids, list) or not tweak_ids:
            raise ValueError("Выберите хотя бы одну настройку")
        unknown = [tweak_id for tweak_id in tweak_ids if tweak_id not in self.titles]
        if unknown:
            raise ValueError("Неизвестная настройка: " + ", ".join(unknown))
        if wallpaper_path:
            wallpaper_path = wallpaper.validate_wallpaper(wallpaper_path)
            previous_wallpaper = wallpaper.get_wallpaper()
        plan_id = self.runner.apply_plan(tweak_ids)
        if wallpaper_path:
            try:
                wallpaper.set_wallpaper(wallpaper_path)
            except (OSError, ValueError):
                try:
                    self.runner.revert_plan(plan_id)
                except (OSError, ValueError, KeyError) as rollback_error:
                    raise RuntimeError(
                        f"Обои не применены, а откат настроек не удался: {rollback_error}"
                    ) from rollback_error
                raise

            try:
                snapshot = backup.load_snapshot(plan_id)
                snapshot["entries"].insert(
                    0,
                    {
                        "type": "wallpaper",
                        "old_path": previous_wallpaper,
                    },
                )
                backup.save_snapshot(plan_id, snapshot["entries"])
            except (OSError, ValueError) as backup_error:
                rollback_errors = []
                try:
                    wallpaper.set_wallpaper(previous_wallpaper)
                except (OSError, ValueError, KeyError) as rollback_error:
                    rollback_errors.append(rollback_error)
                try:
                    self.runner.revert_plan(plan_id)
                except (OSError, ValueError, KeyError) as rollback_error:
                    rollback_errors.append(rollback_error)
                if rollback_errors:
                    details = "; ".join(str(error) for error in rollback_errors)
                    raise RuntimeError(
                        f"Не удалось сохранить резервную копию обоев; ошибки отката: {details}"
                    ) from rollback_errors[0]
                raise RuntimeError(
                    "Не удалось сохранить резервную копию; настройки возвращены"
                ) from backup_error

        message = f"Настройки применены. Резервная копия: {plan_id}"
        if wallpaper_path:
            message += " (включая прежние обои)"
        return message

    def choose_wallpaper(self):
        if self._window is None:
            raise RuntimeError("Окно приложения ещё не готово")
        import webview

        selected = self._window.create_file_dialog(
            webview.FileDialog.OPEN,
            allow_multiple=False,
            file_types=("Изображения (*.bmp;*.jpg;*.jpeg;*.png)",),
        )
        if not selected:
            return None
        return wallpaper.validate_wallpaper(selected[0])

    def open_external_page(self, page):
        urls = {
            "wallpapers": "https://unsplash.com/wallpapers",
            "equalizer": "https://sourceforge.net/projects/equalizerapo/files/latest/download",
        }
        try:
            url = urls[page]
        except KeyError as exc:
            raise ValueError(f"Неизвестная страница: {page}") from exc
        if not webbrowser.open(url, new=2):
            raise OSError("Не удалось открыть ссылку во внешнем браузере")
        return "Страница открыта во внешнем браузере"


def open_window(runner):
    import webview

    api = SettingsApi(runner)
    window = webview.create_window(
        "Configer",
        url=(PROJECT_DIR / "ui" / "index.html").as_uri(),
        js_api=api,
        width=760,
        height=600,
        min_size=(600, 480),
        resizable=True,
    )
    api._window = window
    webview.start()


def main():
    parser = argparse.ArgumentParser(description="Apply or revert Windows tweaks")
    parser.add_argument("--revert", metavar="PLAN_ID", help="revert a saved plan")
    args = parser.parse_args()

    runner = load_runner()

    if args.revert:
        runner.revert_plan(args.revert)
        print(f"Откат выполнен для плана {args.revert}")
        return

    open_window(runner)


if __name__ == "__main__":
    main()
