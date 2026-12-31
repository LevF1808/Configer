import winreg

HIVES = {
    "HKCU": winreg.HKEY_CURRENT_USER,
    "HKLM": winreg.HKEY_LOCAL_MACHINE,
}

VALUE_TYPES = {
    "DWORD": winreg.REG_DWORD,
    "SZ": winreg.REG_SZ,
}


def read_value(hive, path, name):
    try:
        with winreg.OpenKey(HIVES[hive], path, 0, winreg.KEY_READ) as key:
            val, reg_type = winreg.QueryValueEx(key, name)
            return True, val, reg_type
    except FileNotFoundError:
        return False, None, None

def write_value(hive, path, name, value_type, value):
    try:
        reg_type = VALUE_TYPES[value_type]
    except KeyError as exc:
        raise ValueError(f"Unsupported registry value type: {value_type}") from exc
    with winreg.CreateKeyEx(HIVES[hive], path, 0, winreg.KEY_WRITE) as key:
        winreg.SetValueEx(key, name, 0, reg_type, value)

def delete_value(hive, path, name):
    try:
        with winreg.OpenKey(HIVES[hive], path, 0, winreg.KEY_SET_VALUE) as key:
            winreg.DeleteValue(key, name)
    except FileNotFoundError:
        pass