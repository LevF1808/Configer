import argparse
import json
import os
import sys
import webbrowser
from pathlib import Path

from core import backup, registry, wallpaper
from core.runner import Runner

PROJECT_DIR = Path(__file__).resolve().parent
UI_PAGES = {
    "welcome",
    "theme",
    "accent-color",
    "extensions",
    "hidden-files",
    "clipboard",
    "this-pc",
    "text-scale",
    "cursor-size",
    "mouse-speed",
    "taskbar-alignment",
    "taskbar-search",
    "cursor",
    "night-light",
    "auto-hdr",
    "mouse-settings",
    "start-menu",
    "brightness",
    "auto-theme",
    "rainmeter",
    "rainmeter-skin",
    "wallpaper",
    "equalizer",
    "summary",
    "chat",
}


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
            "accent_color": "Акцентный цвет Windows",
            "show_extensions": "Расширения файлов",
            "show_hidden_files": "Скрытые файлы",
            "clipboard_history": "История буфера обмена",
            "explorer_this_pc": "Раздел запуска проводника",
            "text_scale": "Размер текста Windows",
            "cursor_size": "Размер указателя мыши",
            "mouse_speed": "Скорость указателя мыши",
            "mouse_primary_button": "Основная кнопка мыши",
            "mouse_wheel_lines": "Строк прокрутки мыши за шаг",
            "auto_hdr": "Auto HDR",
            "taskbar_alignment": "Выравнивание панели задач",
            "taskbar_search": "Поиск на панели задач",
            "start_recent_items": "Недавние элементы меню «Пуск»",
            "start_track_apps": "Часто используемые приложения меню «Пуск»",
            "start_layout": "Макет меню «Пуск»",
            "custom_cursor": "Курсор мыши",
        }
        self._window = None

    @staticmethod
    def _progress_file():
        app_data = os.environ.get("APPDATA")
        if not app_data:
            app_data = str(Path.home() / "AppData" / "Roaming")
        return Path(app_data) / "Configer" / "ui-state.json"

    def get_last_page(self):
        try:
            state = json.loads(self._progress_file().read_text(encoding="utf-8"))
        except FileNotFoundError:
            return "welcome"
        except json.JSONDecodeError as exc:
            raise ValueError("Файл состояния интерфейса повреждён") from exc

        if not isinstance(state, dict):
            raise ValueError("Неверный формат состояния интерфейса")
        page = state.get("last_page")
        if page == "windows-language":
            return "accent-color"
        if page == "cursor-download":
            return "cursor"
        if not isinstance(page, str) or page not in UI_PAGES:
            raise ValueError("В файле состояния указана неизвестная страница")
        return page

    @staticmethod
    def get_windows_theme():
        path = "Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize"
        for name in ("AppsUseLightTheme", "SystemUsesLightTheme"):
            exists, value, value_type = registry.read_value("HKCU", path, name)
            if not exists:
                continue
            if (
                value_type != registry.VALUE_TYPES["DWORD"]
                or type(value) is not int
                or value not in (0, 1)
            ):
                raise ValueError(f"Недопустимое значение параметра темы Windows: {name}")
            return "light" if value == 1 else "dark"
        return "light"

    @staticmethod
    def _auto_hdr_registry_value():
        exists, value, value_type = registry.read_value(
            "HKCU",
            "Software\\Microsoft\\DirectX\\UserGpuPreferences",
            "DirectXUserGlobalSettings",
            view=32,
        )
        if not exists:
            return ""
        if value_type != registry.VALUE_TYPES["SZ"] or type(value) is not str:
            raise ValueError("Недопустимый формат глобальных параметров DirectX")
        return value

    @staticmethod
    def _parse_auto_hdr_enabled(settings):
        enabled = False
        for item in settings.split(";"):
            key, separator, value = item.partition("=")
            if key.strip().casefold() != "autohdrenable":
                continue
            if not separator or value.strip() not in {"0", "1"}:
                raise ValueError("Недопустимое значение параметра Auto HDR")
            enabled = value.strip() == "1"
        return enabled

    @staticmethod
    def _with_auto_hdr_enabled(settings, enabled):
        settings = SettingsApi._with_directx_flag(
            settings,
            "AutoHDREnable",
            "1" if enabled else "0",
        )
        if enabled:
            settings = SettingsApi._with_directx_flag(
                settings,
                "SwapEffectUpgradeEnable",
                "1",
            )
        return settings

    @staticmethod
    def _with_directx_flag(settings, name, value):
        result = []
        found = False
        for item in settings.split(";"):
            if not item:
                continue
            key, separator, _ = item.partition("=")
            if key.strip().casefold() == name.casefold():
                if not separator:
                    raise ValueError(f"Недопустимый параметр DirectX: {name}")
                if not found:
                    result.append(f"{name}={value}")
                    found = True
            else:
                result.append(item)
        if not found:
            result.append(f"{name}={value}")
        return ";".join(result) + ";"

    def get_auto_hdr_enabled(self):
        return self._parse_auto_hdr_enabled(self._auto_hdr_registry_value())

    @staticmethod
    def get_windows_version():
        version = sys.getwindowsversion()
        if version.major == 10:
            name = "Windows 11" if version.build >= 22000 else "Windows 10"
            supports_windows_11_features = version.build >= 22000
        else:
            name = f"Windows {version.major}.{version.minor}"
            supports_windows_11_features = version.major > 10
        return {
            "name": name,
            "build": version.build,
            "supports_windows_11_features": supports_windows_11_features,
        }

    @staticmethod
    def get_latest_rollback_plan():
        plans = backup.list_available_snapshots()
        return plans[-1] if plans else None

    def revert_latest_settings(self):
        plan_id = self.get_latest_rollback_plan()
        if plan_id is None:
            raise ValueError("Нет доступных резервных копий для отката")
        self.runner.revert_plan(plan_id)
        return f"Откат выполнен для резервной копии: {plan_id}"

    def save_last_page(self, page):
        if not isinstance(page, str) or page not in UI_PAGES:
            raise ValueError(f"Неизвестная страница интерфейса: {page}")
        path = self._progress_file()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(
            json.dumps({"last_page": page}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        return page

    def apply_tweak(self, tweak_id):
        if tweak_id not in self.titles:
            raise ValueError(f"Неизвестная настройка: {tweak_id}")
        if tweak_id == "auto_hdr":
            raise ValueError("Выберите значение Auto HDR на странице настройки дисплея")
        if tweak_id == "custom_cursor":
            raise ValueError("Для курсора выберите стандартный или пользовательский файл")
        plan_id = self.runner.apply_plan([tweak_id])
        return f"{self.titles[tweak_id]} применена. Резервная копия: {plan_id}"

    def apply_settings(self, tweak_ids, wallpaper_path=None, custom_values=None):
        if not isinstance(tweak_ids, list) or (not tweak_ids and not wallpaper_path):
            raise ValueError("Выберите хотя бы одну настройку")
        unknown = [tweak_id for tweak_id in tweak_ids if tweak_id not in self.titles]
        if unknown:
            raise ValueError("Неизвестная настройка: " + ", ".join(unknown))
        if custom_values is not None and not isinstance(custom_values, dict):
            raise ValueError("Пользовательские значения должны быть объектом")
        custom_values = dict(custom_values or {})
        if "auto_hdr" in custom_values and "auto_hdr" not in tweak_ids:
            raise ValueError("Auto HDR не включён в список выбранных настроек")
        if "auto_hdr" in tweak_ids:
            enabled = custom_values.get("auto_hdr")
            if type(enabled) is not bool:
                raise ValueError("Для Auto HDR выберите состояние переключателя")
            current_settings = self._auto_hdr_registry_value()
            custom_values["auto_hdr"] = self._with_auto_hdr_enabled(
                current_settings,
                enabled,
            )
        if "custom_cursor" in tweak_ids and "custom_cursor" not in custom_values:
            raise ValueError("Выберите стандартный курсор или файл .cur/.ani")
        if "custom_cursor" in custom_values:
            if "custom_cursor" not in tweak_ids:
                raise ValueError("Выбранный курсор не включён в настройки")
            cursor_path = custom_values["custom_cursor"]
            if cursor_path == "__windows_default__":
                cursor_path = (
                    Path(os.environ.get("SystemRoot", r"C:\Windows"))
                    / "Cursors"
                    / "aero_arrow.cur"
                )
            else:
                if not isinstance(cursor_path, str):
                    raise ValueError("Путь к файлу курсора должен быть текстом")
                cursor_path = Path(cursor_path)
            if cursor_path.suffix.lower() not in {".cur", ".ani"} or not cursor_path.is_file():
                raise ValueError("Выберите существующий файл курсора .cur или .ani")
            custom_values["custom_cursor"] = str(cursor_path.resolve())
        if wallpaper_path:
            wallpaper_path = wallpaper.validate_wallpaper(wallpaper_path)
            previous_wallpaper = wallpaper.get_wallpaper()
        if custom_values:
            plan_id = self.runner.apply_plan(tweak_ids, custom_values)
        else:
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

    def choose_cursor(self):
        if self._window is None:
            raise RuntimeError("Окно приложения ещё не готово")
        import webview

        selected = self._window.create_file_dialog(
            webview.FileDialog.OPEN,
            allow_multiple=False,
            file_types=("Файлы курсора (*.cur;*.ani)",),
        )
        if not selected:
            return None
        path = Path(selected[0])
        if path.suffix.lower() not in {".cur", ".ani"} or not path.is_file():
            raise ValueError("Выберите существующий файл курсора .cur или .ani")
        return str(path.resolve())

    def open_external_page(self, page):
        urls = {
            "wallpapers": "https://unsplash.com/wallpapers",
            "equalizer": "https://sourceforge.net/projects/equalizerapo/files/latest/download",
            "night-light": "ms-settings:nightlight",
            "auto-hdr": "ms-settings:display",
            "start-menu": "ms-settings:personalization-start",
            "mouse-settings": "ms-settings:mousetouchpad",
            "brightness": "https://twinkletray.com/",
            "auto-theme": "https://github.com/AutoDarkMode/Windows-Auto-Night-Mode/releases",
            "rainmeter": "https://www.rainmeter.net/",
            "rainmeter-skin": "https://visualskins.com/skin/mond",
            "cursor-download": "https://www.rw-designer.com/cursor-library",
        }
        try:
            url = urls[page]
        except KeyError as exc:
            raise ValueError(f"Неизвестная страница: {page}") from exc
        if url.startswith("ms-settings:"):
            try:
                os.startfile(url)
            except OSError as exc:
                raise OSError("Не удалось открыть настройки Windows") from exc
            return "Настройки Windows открыты"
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
        width=900,
        height=680,
        min_size=(800, 600),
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
