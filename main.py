import argparse
import json
from pathlib import Path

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
        }

    def apply_tweak(self, tweak_id):
        if tweak_id not in self.titles:
            raise ValueError(f"Неизвестная настройка: {tweak_id}")
        plan_id = self.runner.apply_plan([tweak_id])
        return f"{self.titles[tweak_id]} применена. Резервная копия: {plan_id}"

    def apply_settings(self, tweak_ids):
        if not isinstance(tweak_ids, list) or not tweak_ids:
            raise ValueError("Выберите хотя бы одну настройку")
        unknown = [tweak_id for tweak_id in tweak_ids if tweak_id not in self.titles]
        if unknown:
            raise ValueError("Неизвестная настройка: " + ", ".join(unknown))
        plan_id = self.runner.apply_plan(tweak_ids)
        return f"Настройки применены. Резервная копия: {plan_id}"


def open_window(runner):
    import webview

    webview.create_window(
        "Configer",
        url=(PROJECT_DIR / "ui" / "index.html").as_uri(),
        js_api=SettingsApi(runner),
        width=760,
        height=600,
        min_size=(600, 480),
        resizable=True,
    )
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