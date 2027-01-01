import winreg

HIVES = {
    "HKCU": winreg.HKEY_CURRENT_USER,
    "HKLM": winreg.HKEY_LOCAL_MACHINE,
}

VALUE_TYPES = {
    "DWORD": winreg.REG_DWORD,
    "SZ": winreg.REG_SZ,
}


def _view_access(view):
    if view is None:
        return 0
    if view == 32:
        return winreg.KEY_WOW64_32KEY
    if view == 64:
        return winreg.KEY_WOW64_64KEY
    raise ValueError(f"Unsupported registry view: {view}")


def read_value(hive, path, name, view=None):
    try:
        access = winreg.KEY_READ | _view_access(view)
        with winreg.OpenKey(HIVES[hive], path, 0, access) as key:
            val, reg_type = winreg.QueryValueEx(key, name)
            return True, val, reg_type
    except FileNotFoundError:
        return False, None, None


def write_value(hive, path, name, value_type, value, view=None):
    try:
        reg_type = VALUE_TYPES[value_type]
    except KeyError as exc:
        raise ValueError(f"Unsupported registry value type: {value_type}") from exc
    access = winreg.KEY_WRITE | _view_access(view)
    with winreg.CreateKeyEx(HIVES[hive], path, 0, access) as key:
        winreg.SetValueEx(key, name, 0, reg_type, value)


def delete_value(hive, path, name, view=None):
    try:
        access = winreg.KEY_SET_VALUE | _view_access(view)
        with winreg.OpenKey(HIVES[hive], path, 0, access) as key:
            winreg.DeleteValue(key, name)
    except FileNotFoundError:
        pass