import argparse
import json
import os
import sys
import webbrowser
from pathlib import Path

from ai import ollama
from core import backup, explorer, registry, wallpaper
from core.runner import Runner

PROJECT_DIR = Path(__file__).resolve().parent
_NO_CUSTOM_VALUE = object()
UI_PAGES = {
    "welcome",
    "theme",
    "accent-color",
    "extensions",
    "hidden-files",
    "clipboard",
    "this-pc",
    "explorer-quick-access",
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
    "sound-settings",
    "equalizer",
    "summary",
    "chat",
}
AI_SETTING_DESCRIPTIONS = {
    "dark_theme": "Тёмная тема Windows и приложений",
    "light_theme": "Светлая тема Windows и приложений",
    "show_extensions": "Показывать расширения файлов",
    "show_hidden_files": "Показывать скрытые файлы (не системные)",
    "clipboard_history": "Включить историю буфера обмена Win+V",
    "explorer_this_pc": "Открывать Проводник в разделе «Этот компьютер»",
    "text_scale": "Масштаб текста Windows",
    "cursor_size": "Размер указателя мыши",
    "mouse_speed": "Скорость указателя мыши",
    "taskbar_alignment": "Выравнивание панели задач Windows 11",
    "taskbar_search": "Отображение поиска на панели задач",
    "mouse_primary_button": "Основная кнопка мыши",
    "mouse_wheel_lines": "Число строк прокрутки за шаг колёсика",
    "start_recent_items": "Показывать недавние элементы в меню «Пуск»",
    "start_track_apps": "Показывать часто используемые приложения",
    "start_layout": "Макет меню «Пуск»",
}
AI_WINDOWS_11_ONLY_SETTINGS = {"taskbar_alignment", "start_layout"}
AI_VALUE_LABELS = {
    "dark_theme": {"0": "Тёмная"},
    "dark_system_theme": {"0": "Тёмная"},
    "light_theme": {"1": "Светлая"},
    "light_system_theme": {"1": "Светлая"},
    "show_extensions": {"0": "Показывать", "1": "Скрыть"},
    "show_hidden_files": {"0": "Скрыть", "1": "Показывать"},
    "clipboard_history": {"0": "Выключена", "1": "Включена"},
    "explorer_this_pc": {"1": "Этот компьютер", "2": "Быстрый доступ"},
    "mouse_speed": {
        str(number): f"{number}/20"
        for number in range(1, 21)
    },
    "mouse_primary_button": {"0": "Левая", "1": "Правая"},
    "mouse_wheel_lines": {
        "1": "1 строка",
        "3": "3 строки",
        "5": "5 строк",
        "10": "10 строк",
    },
    "taskbar_alignment": {"0": "Слева", "1": "По центру"},
    "taskbar_search": {
        "0": "Скрыть",
        "1": "Только значок",
        "2": "Строка поиска",
    },
    "start_recent_items": {"0": "Скрыть", "1": "Показывать"},
    "start_track_apps": {"0": "Скрыть", "1": "Показывать"},
    "start_layout": {
        "0": "По умолчанию",
        "1": "Больше закреплённых",
        "2": "Больше рекомендаций",
    },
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
            "explorer_quick_access": "Папки быстрого доступа проводника",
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
        self._live_plans = {}
        self._live_plan_order = []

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
        if any(
            live_plan["plan_id"] == plan_id
            for live_plan in self._live_plans.values()
        ):
            self._revert_live_plans()
            return "Откат выполнен для всех изменений текущего сеанса"
        self.runner.revert_plan(plan_id)
        return f"Откат выполнен для резервной копии: {plan_id}"

    def _revert_live_plans(self, keys=None):
        selected_keys = set(keys) if keys is not None else set(self._live_plans)
        for key in reversed(self._live_plan_order.copy()):
            if key not in selected_keys:
                continue
            self.runner.revert_plan(self._live_plans[key]["plan_id"])
            del self._live_plans[key]
            self._live_plan_order.remove(key)

    def apply_live_settings(self, tweak_ids, wallpaper_path=None, custom_values=None):
        if not isinstance(tweak_ids, list):
            raise ValueError("Список настроек должен быть массивом")
        if custom_values is not None and not isinstance(custom_values, dict):
            raise ValueError("Пользовательские значения должны быть объектом")
        custom_values = dict(custom_values or {})
        unknown = [tweak_id for tweak_id in tweak_ids if tweak_id not in self.titles]
        if unknown:
            raise ValueError("Неизвестная настройка: " + ", ".join(unknown))
        invalid_values = set(custom_values) - set(tweak_ids)
        if invalid_values:
            raise ValueError("Значения заданы для невыбранных настроек")

        desired = {}
        for tweak_id in tweak_ids:
            key = "windows_theme" if tweak_id in {"dark_theme", "light_theme"} else tweak_id
            if key in desired:
                raise ValueError("В одной теме можно выбрать только один вариант")
            value = custom_values.get(tweak_id, _NO_CUSTOM_VALUE)
            desired[key] = (tweak_id, value)
        if wallpaper_path:
            desired["wallpaper"] = (None, wallpaper_path)

        changed_keys = [
            key
            for key, live_plan in self._live_plans.items()
            if key not in desired or live_plan["state"] != desired[key]
        ]
        self._revert_live_plans(changed_keys)

        messages = []
        for key, state in desired.items():
            if key in self._live_plans:
                continue
            tweak_id, value = state
            if key == "wallpaper":
                settings = ([], value, None)
            else:
                values = (
                    None
                    if value is _NO_CUSTOM_VALUE
                    else {tweak_id: value}
                )
                settings = ([tweak_id], None, values)

            previous_plans = set(backup.list_available_snapshots())
            try:
                message, plan_id = self._apply_settings_with_plan(*settings)
            except RuntimeError:
                new_plans = sorted(
                    set(backup.list_available_snapshots()) - previous_plans
                )
                if new_plans:
                    self._remember_live_plan(key, state, new_plans[-1])
                raise
            self._remember_live_plan(key, state, plan_id)
            messages.append(message)

        plan_ids = [
            self._live_plans[key]["plan_id"]
            for key in self._live_plan_order
        ]
        if messages:
            message = " ".join(messages)
        elif plan_ids:
            message = "Изменения уже применены."
        else:
            message = "Изменения возвращены к исходным значениям."
        return {
            "plan_id": plan_ids[-1] if plan_ids else None,
            "plan_ids": plan_ids,
            "message": message,
        }

    def get_ai_options(self):
        profiles = [
            {
                "id": profile_id,
                "label": profile["label"],
                "model": profile["model"],
                "description": profile["description"],
                "size": profile["size"],
            }
            for profile_id, profile in ollama.MODEL_PROFILES.items()
        ]
        try:
            installed_models = ollama.list_models()
        except ollama.OllamaError as exc:
            if ollama.start_server():
                try:
                    installed_models = ollama.list_models()
                except ollama.OllamaError as retry_exc:
                    exc = retry_exc
                else:
                    return {
                        "available": True,
                        "message": "Ollama подключён. Модели работают локально на этом компьютере.",
                        "profiles": profiles,
                        "installed_models": installed_models,
                        "ollama_installed": ollama.ollama_installed(),
                    }
            return {
                "available": False,
                "message": (
                    "Ollama не найден. Установите его, чтобы запустить локальный ИИ."
                    if not ollama.ollama_installed()
                    else str(exc)
                ),
                "profiles": profiles,
                "installed_models": [],
                "ollama_installed": ollama.ollama_installed(),
            }
        return {
            "available": True,
            "message": "Ollama подключён. Модели работают локально на этом компьютере.",
            "profiles": profiles,
            "installed_models": installed_models,
            "ollama_installed": ollama.ollama_installed(),
        }

    @staticmethod
    def install_ollama():
        return ollama.start_ollama_install()

    @staticmethod
    def get_ollama_install_status():
        return ollama.get_ollama_install_status()

    @staticmethod
    def download_ai_model(profile_id):
        return ollama.start_model_download(profile_id)

    @staticmethod
    def get_ai_model_download_status():
        return ollama.get_model_download_status()

    def recommend_ai_settings(self, user_request, profile_id, language="ru"):
        settings = self._ai_settings_catalog()
        recommendation = ollama.recommend_settings(
            user_request,
            profile_id,
            settings,
            language,
        )
        tweak_ids, custom_values, resolved_ids, summary = (
            self._validate_ai_recommendation(recommendation)
        )
        return {
            "tweak_ids": tweak_ids,
            "custom_values": custom_values,
            "summary": summary,
            "changes": self._describe_ai_changes(resolved_ids, custom_values),
        }

    def apply_ai_recommendation(self, recommendation, language="ru"):
        if not isinstance(language, str) or language not in {"ru", "en"}:
            raise ValueError("Language must be 'ru' or 'en'")
        tweak_ids, custom_values, resolved_ids, summary = (
            self._validate_ai_recommendation(recommendation)
        )
        if not tweak_ids:
            raise ValueError("В плане нет настроек для применения")

        desired_keys = {
            "windows_theme" if tweak_id in {"dark_theme", "light_theme"} else tweak_id
            for tweak_id in tweak_ids
        }
        desired_states = {
            key: live_plan["state"]
            for key, live_plan in self._live_plans.items()
            if key not in desired_keys
        }
        for tweak_id in tweak_ids:
            key = "windows_theme" if tweak_id in {"dark_theme", "light_theme"} else tweak_id
            value = custom_values.get(tweak_id, _NO_CUSTOM_VALUE)
            desired_states[key] = (tweak_id, value)

        merged_tweak_ids = []
        merged_values = {}
        wallpaper_path = None
        for key, (tweak_id, value) in desired_states.items():
            if key == "wallpaper":
                wallpaper_path = value
                continue
            merged_tweak_ids.append(tweak_id)
            if value is not _NO_CUSTOM_VALUE:
                merged_values[tweak_id] = value

        result = self.apply_live_settings(
            merged_tweak_ids,
            wallpaper_path=wallpaper_path,
            custom_values=merged_values,
        )
        changes = self._describe_ai_changes(resolved_ids, custom_values)
        changed_labels = ", ".join(
            f"{change['label']} — {change['value']}" for change in changes
        )
        if language == "en":
            applied_summary = (
                f"Settings changed. Summary: {summary}"
                if changed_labels
                else f"No settings were applied. Summary: {summary}"
            )
        else:
            applied_summary = (
                f"Изменено: {changed_labels}. Кратко: {summary}"
                if changed_labels
                else f"Изменения не применялись. Кратко: {summary}"
            )
        return {
            "message": result["message"],
            "summary": applied_summary,
            "plan_ids": result["plan_ids"],
            "changes": changes,
        }

    def _ai_settings_catalog(self):
        result = []
        supports_windows_11 = self.get_windows_version()[
            "supports_windows_11_features"
        ]
        for tweak_id, description in AI_SETTING_DESCRIPTIONS.items():
            if (
                tweak_id in AI_WINDOWS_11_ONLY_SETTINGS
                and not supports_windows_11
            ):
                continue
            tweak = self.runner.tweaks_by_id.get(tweak_id)
            if tweak is None:
                continue
            setting = {
                "id": tweak_id,
                "label": self.titles.get(tweak_id, tweak["title"]),
                "description": description,
                "default_value": tweak["value"],
            }
            options = tweak.get("customizable")
            if options:
                if "allowed" in options:
                    setting["allowed_values"] = options["allowed"]
                elif options.get("value_type") == "DWORD":
                    setting["minimum"] = options["min"]
                    setting["maximum"] = options["max"]
                    setting["step"] = options.get("step", 1)
                else:
                    raise ValueError(
                        f"Настройка {tweak_id} не поддерживает безопасный режим ИИ"
                    )
            result.append(setting)
        return result

    def _validate_ai_recommendation(self, recommendation):
        if not isinstance(recommendation, dict) or set(recommendation) != {
            "tweak_ids",
            "custom_values",
            "summary",
        }:
            raise ValueError("ИИ вернул план неверного формата")
        tweak_ids = recommendation["tweak_ids"]
        custom_values = recommendation["custom_values"]
        summary = recommendation["summary"]
        if (
            not isinstance(tweak_ids, list)
            or len(tweak_ids) > ollama.MAX_RECOMMENDED_SETTINGS
            or any(not isinstance(tweak_id, str) for tweak_id in tweak_ids)
            or len(set(tweak_ids)) != len(tweak_ids)
        ):
            raise ValueError("ИИ вернул недопустимый список настроек")
        if not isinstance(custom_values, dict):
            raise ValueError("ИИ вернул недопустимые значения настроек")
        if not isinstance(summary, str) or not summary.strip() or len(summary) > 300:
            raise ValueError("ИИ не вернул краткое описание плана")
        allowed_ids = set(AI_SETTING_DESCRIPTIONS)
        if not self.get_windows_version()["supports_windows_11_features"]:
            allowed_ids -= AI_WINDOWS_11_ONLY_SETTINGS
        if any(tweak_id not in allowed_ids for tweak_id in tweak_ids):
            raise ValueError("ИИ предложил настройку, недоступную в безопасном режиме")
        if set(custom_values) - set(tweak_ids):
            raise ValueError("ИИ указал значения для невыбранных настроек")

        resolved_ids = self.runner.resolve_plan(tweak_ids)
        self.runner._validated_values(resolved_ids, custom_values)
        targets = {}
        for tweak_id in resolved_ids:
            tweak = self.runner.tweaks_by_id[tweak_id]
            value = custom_values.get(tweak_id, tweak["value"])
            target = (
                tweak["hive"],
                tweak["path"],
                tweak["name"],
                tweak.get("registry_view"),
            )
            if target in targets and targets[target] != value:
                raise ValueError("ИИ предложил противоречащие друг другу настройки")
            targets[target] = value
        return tweak_ids, custom_values, resolved_ids, summary.strip()

    def _describe_ai_changes(self, tweak_ids, custom_values):
        changes = []
        for tweak_id in tweak_ids:
            tweak = self.runner.tweaks_by_id[tweak_id]
            value = custom_values.get(tweak_id, tweak["value"])
            labels = AI_VALUE_LABELS.get(tweak_id, {})
            value_label = labels.get(str(value), str(value))
            changes.append(
                {
                    "id": tweak_id,
                    "label": self.titles.get(tweak_id, tweak["title"]),
                    "value": value_label,
                }
            )
        return changes

    def _remember_live_plan(self, key, state, plan_id):
        self._live_plans[key] = {"state": state, "plan_id": plan_id}
        self._live_plan_order.append(key)

    def get_live_plan_ids(self):
        return [
            self._live_plans[key]["plan_id"]
            for key in self._live_plan_order
        ]

    def reset_live_settings(self):
        if not self._live_plans:
            return "Активных изменений для отмены нет."
        self._revert_live_plans()
        return "Изменения текущего сеанса отменены."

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
        if tweak_id == "explorer_quick_access":
            raise ValueError("Выберите папки быстрого доступа на странице проводника")
        if tweak_id == "auto_hdr":
            raise ValueError("Выберите значение Auto HDR на странице настройки дисплея")
        if tweak_id == "custom_cursor":
            raise ValueError("Для курсора выберите стандартный или пользовательский файл")
        plan_id = self.runner.apply_plan([tweak_id])
        return f"{self.titles[tweak_id]} применена. Резервная копия: {plan_id}"

    def apply_settings(self, tweak_ids, wallpaper_path=None, custom_values=None):
        message, _ = self._apply_settings_with_plan(
            tweak_ids,
            wallpaper_path,
            custom_values,
        )
        return message

    def _apply_settings_with_plan(
        self,
        tweak_ids,
        wallpaper_path=None,
        custom_values=None,
    ):
        if not isinstance(tweak_ids, list) or (not tweak_ids and not wallpaper_path):
            raise ValueError("Выберите хотя бы одну настройку")
        unknown = [tweak_id for tweak_id in tweak_ids if tweak_id not in self.titles]
        if unknown:
            raise ValueError("Неизвестная настройка: " + ", ".join(unknown))
        if custom_values is not None and not isinstance(custom_values, dict):
            raise ValueError("Пользовательские значения должны быть объектом")
        custom_values = dict(custom_values or {})
        quick_access_key = "explorer_quick_access"
        quick_access_folders = None
        if quick_access_key in custom_values:
            if quick_access_key not in tweak_ids:
                raise ValueError("Папки быстрого доступа не включены в настройки")
            quick_access_folders = explorer.validate_folder_ids(
                custom_values.pop(quick_access_key)
            )
        elif quick_access_key in tweak_ids:
            raise ValueError("Выберите папки быстрого доступа")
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
        previous_quick_access_folders = (
            explorer.get_pinned_folder_ids()
            if quick_access_folders is not None
            else None
        )
        registry_tweak_ids = [
            tweak_id for tweak_id in tweak_ids if tweak_id != quick_access_key
        ]
        if custom_values:
            plan_id = self.runner.apply_plan(registry_tweak_ids, custom_values)
        else:
            plan_id = self.runner.apply_plan(registry_tweak_ids)
        if quick_access_folders is not None:
            try:
                snapshot = backup.load_snapshot(plan_id)
                snapshot["entries"].append(
                    {
                        "type": quick_access_key,
                        "folder_ids": previous_quick_access_folders,
                    }
                )
                backup.save_snapshot(plan_id, snapshot["entries"])
                explorer.set_pinned_folder_ids(quick_access_folders)
            except (
                OSError,
                ValueError,
                RuntimeError,
                KeyError,
                TypeError,
            ) as apply_error:
                try:
                    self.runner.revert_plan(plan_id)
                except (
                    OSError,
                    ValueError,
                    KeyError,
                    RuntimeError,
                    TypeError,
                ) as rollback_error:
                    raise RuntimeError(
                        f"Не удалось применить папки быстрого доступа, а откат "
                        f"настроек не удался: {rollback_error}"
                    ) from rollback_error
                raise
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
        return message, plan_id

    @staticmethod
    def get_explorer_quick_access_folders():
        return explorer.get_pinned_folder_ids()

    def choose_wallpaper(self, language="ru"):
        if not isinstance(language, str) or language not in {"ru", "en"}:
            raise ValueError("Language must be 'ru' or 'en'")
        if self._window is None:
            raise RuntimeError("Окно приложения ещё не готово")
        import webview

        file_type = (
            "Images (*.bmp;*.jpg;*.jpeg;*.png)"
            if language == "en"
            else "Изображения (*.bmp;*.jpg;*.jpeg;*.png)"
        )
        selected = self._window.create_file_dialog(
            webview.FileDialog.OPEN,
            allow_multiple=False,
            file_types=(file_type,),
        )
        if not selected:
            return None
        return wallpaper.validate_wallpaper(selected[0])

    def choose_cursor(self, language="ru"):
        if not isinstance(language, str) or language not in {"ru", "en"}:
            raise ValueError("Language must be 'ru' or 'en'")
        if self._window is None:
            raise RuntimeError("Окно приложения ещё не готово")
        import webview

        file_type = (
            "Cursor files (*.cur;*.ani)"
            if language == "en"
            else "Файлы курсора (*.cur;*.ani)"
        )
        selected = self._window.create_file_dialog(
            webview.FileDialog.OPEN,
            allow_multiple=False,
            file_types=(file_type,),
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
            "sound-settings": "ms-settings:sound",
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
        height=950,
        min_size=(800, 660),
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
