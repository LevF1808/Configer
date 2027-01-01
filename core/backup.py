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

def list_available_snapshots():
    if not BACKUP_DIR.exists():
        return []
    return sorted(
        path.stem
        for path in BACKUP_DIR.glob("*.json")
        if path.is_file()
        and not (BACKUP_DIR / f"{path.stem}.reverted").exists()
    )

def mark_reverted(plan_id):
    snapshot_path = BACKUP_DIR / f"{plan_id}.json"
    if not snapshot_path.is_file():
        raise FileNotFoundError(f"Резервная копия не найдена: {plan_id}")
    marker_path = BACKUP_DIR / f"{plan_id}.reverted"
    marker_path.write_text("reverted\n", encoding="utf-8")
    return marker_path