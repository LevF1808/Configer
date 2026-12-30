from datetime import datetime
from core import backup, registry

class Runner:
    def __init__(self, tweaks_by_id):
        self.tweaks_by_id = tweaks_by_id

    def dry_run(self, ids):
        result = []
        for i in ids:
            t = self.tweaks_by_id.get(i)
            if not t:
                continue
            existed, current, _ = registry.read_value(t["hive"], t["path"], t["name"])
            result.append({
                "id": i,
                "title": t["title"],
                "before": current if existed else None,
                "after": t["value"],
            })
        return result

    def apply_plan(self, ids):
        plan_id = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        entries = []
        for i in ids:
            t = self.tweaks_by_id.get(i)
            if not t:
                continue
            existed, old_val, old_type = registry.read_value(t["hive"], t["path"], t["name"])
            entries.append({
                "id": i,
                "type": "registry",
                "hive": t["hive"],
                "path": t["path"],
                "name": t["name"],
                "existed": existed,
                "old_value": old_val,
                "old_value_type": old_type,
            })
            registry.write_value(t["hive"], t["path"], t["name"], t["value_type"], t["value"])
        backup.save_snapshot(plan_id, entries)
        return plan_id

    def revert_plan(self, plan_id):
        data = backup.load_snapshot(plan_id)
        for e in reversed(data["entries"]):
            if e["existed"]:
                v_type = "DWORD" if e["old_value_type"] == 4 else "SZ"
                registry.write_value(e["hive"], e["path"], e["name"], v_type, e["old_value"])
            else:
                registry.delete_value(e["hive"], e["path"], e["name"])