import json
from pathlib import Path
from core.runner import Runner

tweaks = json.loads(Path("catalog/tweaks.json").read_text(encoding="utf-8"))
runner = Runner({t["id"]: t for t in tweaks})

ids = ["dark_theme"]
print("До применения:", runner.dry_run(ids))

plan_id = runner.apply_plan(ids)
print(f"Применено. Снимок: backups/{plan_id}.json")

input("Проверь тему Windows и нажми Enter для отката...")
runner.revert_plan(plan_id)
print("Откачено:", runner.dry_run(ids))