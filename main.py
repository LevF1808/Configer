import argparse
import json
from pathlib import Path
from core.runner import Runner


def main():
    parser = argparse.ArgumentParser(description="Apply or revert Windows tweaks")
    parser.add_argument("--revert", metavar="PLAN_ID", help="revert a saved plan")
    args = parser.parse_args()

    tweaks = json.loads(Path("catalog/tweaks.json").read_text(encoding="utf-8"))
    runner = Runner({t["id"]: t for t in tweaks})

    if args.revert:
        runner.revert_plan(args.revert)
        print(f"Откат выполнен для плана {args.revert}")
        return

    ids = ["dark_theme"]
    print("До применения:", runner.dry_run(ids))
    plan_id = runner.apply_plan(ids)
    print(f"Применено. Снимок: backups/{plan_id}.json")
    print(f"Для отката запустите: python main.py --revert {plan_id}")


if __name__ == "__main__":
    main()