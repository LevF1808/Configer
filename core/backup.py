import json
from pathlib import Path

BACKUP_DIR = Path(__file__).resolve().parents[1] / "backups"

def save_snapshot(plan_id, entries):
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    path = BACKUP_DIR / f"{plan_id}.json"
    data = {"plan_id": plan_id, "entries": entries}
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return path

def load_snapshot(plan_id):
    path = BACKUP_DIR / f"{plan_id}.json"
    return json.loads(path.read_text(encoding="utf-8"))