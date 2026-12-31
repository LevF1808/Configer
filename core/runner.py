from datetime import datetime
from core import backup, registry
from core import shell_refresh

class Runner:
    def __init__(self, tweaks_by_id):
        self.tweaks_by_id = tweaks_by_id
        self._validate_catalog()

    def dry_run(self, ids):
        result = []
        for i in self.resolve_plan(ids):
            t = self.tweaks_by_id[i]
            existed, current, _ = registry.read_value(t["hive"], t["path"], t["name"])
            result.append({
                "id": i,
                "title": t["title"],
                "before": current if existed else None,
                "after": t["value"],
            })
        return result

    def apply_plan(self, ids):
        resolved_ids = self.resolve_plan(ids)
        plan_id = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        entries = []
        changed_tweaks = []
        for i in resolved_ids:
            t = self.tweaks_by_id[i]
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
            if (
                not existed
                or old_val != t["value"]
                or old_type != registry.VALUE_TYPES[t["value_type"]]
            ):
                changed_tweaks.append(t)
        backup.save_snapshot(plan_id, entries)
        shell_refresh.refresh_shell(changed_tweaks)
        return plan_id

    def revert_plan(self, plan_id):
        data = backup.load_snapshot(plan_id)
        changed_tweaks = []
        for e in reversed(data["entries"]):
            if e.get("type") == "wallpaper":
                from core import wallpaper

                wallpaper.set_wallpaper(e["old_path"])
                continue
            existed, current, current_type = registry.read_value(
                e["hive"], e["path"], e["name"]
            )
            if e["existed"]:
                v_type = "DWORD" if e["old_value_type"] == 4 else "SZ"
                registry.write_value(e["hive"], e["path"], e["name"], v_type, e["old_value"])
            else:
                registry.delete_value(e["hive"], e["path"], e["name"])
            if (
                existed != e["existed"]
                or (
                    existed
                    and (
                        current != e["old_value"]
                        or current_type != e["old_value_type"]
                    )
                )
            ):
                tweak = self.tweaks_by_id.get(e.get("id"))
                if tweak:
                    changed_tweaks.append(tweak)
        shell_refresh.refresh_shell(changed_tweaks)

    def dependency_graph(self):
        nodes = []
        requires = []
        conflicts = set()
        groups = {}
        for tweak_id, tweak in self.tweaks_by_id.items():
            group = tweak.get("group", tweak.get("category", "other"))
            nodes.append({"id": tweak_id, "title": tweak["title"], "group": group})
            groups.setdefault(group, []).append(tweak_id)
            for required_id in tweak.get("requires", []):
                requires.append({"from": tweak_id, "to": required_id})
            for conflict_id in tweak.get("conflicts_with", []):
                conflicts.add(tuple(sorted((tweak_id, conflict_id))))
        return {
            "nodes": nodes,
            "groups": groups,
            "requires": requires,
            "conflicts": [
                {"from": first, "to": second}
                for first, second in sorted(conflicts)
            ],
        }

    def resolve_plan(self, ids):
        requested = list(dict.fromkeys(ids))
        unknown = [tweak_id for tweak_id in requested if tweak_id not in self.tweaks_by_id]
        if unknown:
            raise ValueError("Unknown tweak id(s): " + ", ".join(unknown))

        resolved = []
        visited = set()

        def add_with_requirements(tweak_id):
            if tweak_id in visited:
                return
            visited.add(tweak_id)
            for required_id in self.tweaks_by_id[tweak_id].get("requires", []):
                add_with_requirements(required_id)
            resolved.append(tweak_id)

        for tweak_id in requested:
            add_with_requirements(tweak_id)

        selected = set(resolved)
        for tweak_id in resolved:
            conflicts = self.tweaks_by_id[tweak_id].get("conflicts_with", [])
            for conflict_id in conflicts:
                if conflict_id in selected:
                    raise ValueError(
                        f"Tweaks '{tweak_id}' and '{conflict_id}' conflict"
                    )
        return resolved

    def _validate_catalog(self):
        for tweak_id, tweak in self.tweaks_by_id.items():
            for relation in ("requires", "conflicts_with"):
                related_ids = tweak.get(relation, [])
                if not isinstance(related_ids, list):
                    raise ValueError(f"'{relation}' for '{tweak_id}' must be a list")
                if any(not isinstance(related_id, str) for related_id in related_ids):
                    raise ValueError(f"'{relation}' for '{tweak_id}' must contain ids")
                if len(related_ids) != len(set(related_ids)):
                    raise ValueError(f"Duplicate '{relation}' entry for '{tweak_id}'")
                for related_id in related_ids:
                    if related_id not in self.tweaks_by_id:
                        raise ValueError(
                            f"'{tweak_id}' has unknown {relation} id '{related_id}'"
                        )
                    if related_id == tweak_id:
                        raise ValueError(f"'{tweak_id}' cannot relate to itself")

        visiting = set()
        visited = set()

        def visit(tweak_id):
            if tweak_id in visiting:
                raise ValueError(f"Dependency cycle includes '{tweak_id}'")
            if tweak_id in visited:
                return
            visiting.add(tweak_id)
            for required_id in self.tweaks_by_id[tweak_id].get("requires", []):
                visit(required_id)
            visiting.remove(tweak_id)
            visited.add(tweak_id)

        for tweak_id in self.tweaks_by_id:
            visit(tweak_id)
