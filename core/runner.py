from datetime import datetime
from core import backup, explorer, registry
from core import shell_refresh


class Runner:
    def __init__(self, tweaks_by_id):
        self.tweaks_by_id = tweaks_by_id
        self._validate_catalog()

    def dry_run(self, ids, values=None):
        resolved_ids = self.resolve_plan(ids)
        values = self._validated_values(resolved_ids, values)
        result = []
        for i in resolved_ids:
            t = self.tweaks_by_id[i]
            existed, current, _ = self._read_value(t)
            result.append({
                "id": i,
                "title": t["title"],
                "before": current if existed else None,
                "after": values.get(i, t["value"]),
            })
        return result

    def apply_plan(self, ids, values=None):
        resolved_ids = self.resolve_plan(ids)
        values = self._validated_values(resolved_ids, values)
        timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S-%f")
        plan_id = timestamp
        suffix = 1
        while (backup.BACKUP_DIR / f"{plan_id}.json").exists():
            plan_id = f"{timestamp}-{suffix}"
            suffix += 1
        entries = []
        changed_tweaks = []
        for i in resolved_ids:
            t = self.tweaks_by_id[i]
            value = values.get(i, t["value"])
            existed, old_val, old_type = self._read_value(t)
            entry = {
                "id": i,
                "type": "registry",
                "hive": t["hive"],
                "path": t["path"],
                "name": t["name"],
                "existed": existed,
                "old_value": old_val,
                "old_value_type": old_type,
            }
            if "registry_view" in t:
                entry["registry_view"] = t["registry_view"]
            entries.append(entry)
            if (
                not existed
                or old_val != value
                or old_type != registry.VALUE_TYPES[t["value_type"]]
            ):
                changed_tweaks.append(t)
        backup.save_snapshot(plan_id, entries)
        applied_entries = []
        try:
            for tweak_id, entry in zip(resolved_ids, entries):
                applied_entries.append(entry)
                self._write_value(
                    self.tweaks_by_id[tweak_id],
                    values.get(tweak_id, self.tweaks_by_id[tweak_id]["value"]),
                )
        except (OSError, ValueError) as apply_error:
            rollback_errors = []
            for entry in reversed(applied_entries):
                try:
                    self._restore_registry_entry(entry)
                except (OSError, ValueError, KeyError) as rollback_error:
                    rollback_errors.append(rollback_error)
            if rollback_errors:
                details = "; ".join(str(error) for error in rollback_errors)
                raise RuntimeError(
                    f"Не удалось применить настройки ({apply_error}); "
                    f"ошибки отката: {details}"
                ) from apply_error
            try:
                backup.mark_reverted(plan_id)
            except (OSError, ValueError) as marker_error:
                raise RuntimeError(
                    "Настройки не применены, прежние значения восстановлены, "
                    "но резервную копию не удалось отметить как отменённую"
                ) from marker_error
            raise
        try:
            shell_refresh.refresh_shell(changed_tweaks)
        except OSError as exc:
            raise RuntimeError(
                f"Настройки применены, но не удалось обновить оболочку Windows: "
                f"{exc}. Резервная копия: {plan_id}"
            ) from exc
        return plan_id

    @staticmethod
    def _read_value(tweak):
        arguments = (tweak["hive"], tweak["path"], tweak["name"])
        if "registry_view" not in tweak:
            return registry.read_value(*arguments)
        return registry.read_value(*arguments, view=tweak["registry_view"])

    @staticmethod
    def _write_value(tweak, value):
        arguments = (
            tweak["hive"],
            tweak["path"],
            tweak["name"],
            tweak["value_type"],
            value,
        )
        if "registry_view" not in tweak:
            return registry.write_value(*arguments)
        return registry.write_value(*arguments, view=tweak["registry_view"])

    @staticmethod
    def _restore_registry_entry(entry):
        view = entry.get("registry_view")
        if entry["existed"]:
            value_type = (
                "DWORD"
                if entry["old_value_type"] == registry.VALUE_TYPES["DWORD"]
                else "SZ"
            )
            arguments = (
                entry["hive"],
                entry["path"],
                entry["name"],
                value_type,
                entry["old_value"],
            )
            if view is None:
                registry.write_value(*arguments)
            else:
                registry.write_value(*arguments, view=view)
        elif view is None:
            registry.delete_value(entry["hive"], entry["path"], entry["name"])
        else:
            registry.delete_value(
                entry["hive"],
                entry["path"],
                entry["name"],
                view=view,
            )

    def _validated_values(self, ids, values):
        if values is None:
            return {}
        if not isinstance(values, dict):
            raise ValueError("Custom tweak values must be an object")

        selected_ids = set(ids)
        validated = {}
        for tweak_id, value in values.items():
            if tweak_id not in selected_ids:
                raise ValueError(f"Custom value provided for unselected tweak '{tweak_id}'")
            tweak = self.tweaks_by_id[tweak_id]
            options = tweak.get("customizable")
            if not isinstance(options, dict):
                raise ValueError(f"Tweak '{tweak_id}' does not accept a custom value")

            if "allowed" in options:
                if not any(
                    type(value) is type(allowed) and value == allowed
                    for allowed in options["allowed"]
                ):
                    raise ValueError(f"Invalid value for tweak '{tweak_id}'")
            elif options.get("value_type") == "DWORD":
                if type(value) is not int:
                    raise ValueError(f"Value for tweak '{tweak_id}' must be an integer")
                minimum = options["min"]
                maximum = options["max"]
                step = options.get("step", 1)
                if value < minimum or value > maximum or (value - minimum) % step:
                    raise ValueError(f"Value for tweak '{tweak_id}' is out of range")
            elif options.get("value_type") == "SZ":
                if not isinstance(value, str) or not options["min_length"] <= len(value) <= options["max_length"]:
                    raise ValueError(f"Invalid text value for tweak '{tweak_id}'")
            else:
                raise ValueError(f"Invalid custom value configuration for tweak '{tweak_id}'")
            validated[tweak_id] = value
        return validated

    def revert_plan(self, plan_id):
        data = backup.load_snapshot(plan_id)
        changed_tweaks = []
        for e in reversed(data["entries"]):
            if e.get("type") == "explorer_quick_access":
                explorer.set_pinned_folder_ids(e["folder_ids"])
                continue
            if e.get("type") == "wallpaper":
                from core import wallpaper

                wallpaper.set_wallpaper(e["old_path"])
                continue
            view = e.get("registry_view")
            if view is None:
                existed, current, current_type = registry.read_value(
                    e["hive"], e["path"], e["name"]
                )
            else:
                existed, current, current_type = registry.read_value(
                    e["hive"], e["path"], e["name"], view=view
                )
            if e["existed"]:
                v_type = "DWORD" if e["old_value_type"] == 4 else "SZ"
                if view is None:
                    registry.write_value(
                        e["hive"], e["path"], e["name"], v_type, e["old_value"]
                    )
                else:
                    registry.write_value(
                        e["hive"], e["path"], e["name"], v_type, e["old_value"],
                        view=view,
                    )
            else:
                if view is None:
                    registry.delete_value(e["hive"], e["path"], e["name"])
                else:
                    registry.delete_value(
                        e["hive"], e["path"], e["name"], view=view
                    )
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
        backup.mark_reverted(plan_id)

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
