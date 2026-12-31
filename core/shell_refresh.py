import subprocess


HWND_BROADCAST = 0xFFFF
WM_SETTINGCHANGE = 0x001A
SMTO_ABORTIFHUNG = 0x0002
SPI_SETCURSORS = 0x0057
SPIF_UPDATEINIFILE = 0x0001
SPIF_SENDCHANGE = 0x0002


def refresh_shell(tweaks):
    settings = set()
    restart_explorer = False
    reload_cursors = False
    for tweak in tweaks:
        refresh = tweak.get("refresh", {})
        setting = refresh.get("setting")
        if setting:
            settings.add(setting)
        restart_explorer = restart_explorer or refresh.get("restart_explorer", False)
        reload_cursors = reload_cursors or refresh.get("reload_cursors", False)

    if not settings and not restart_explorer and not reload_cursors:
        return

    if not hasattr(subprocess, "CREATE_NO_WINDOW"):
        raise OSError("Windows shell refresh is only supported on Windows")

    for setting in sorted(settings):
        _broadcast_setting_change(setting)

    if reload_cursors:
        _reload_cursors()

    if restart_explorer:
        _restart_explorer()


def _reload_cursors():
    import ctypes

    system_parameters_info = ctypes.WinDLL(
        "user32", use_last_error=True
    ).SystemParametersInfoW
    system_parameters_info.argtypes = [
        ctypes.c_uint,
        ctypes.c_uint,
        ctypes.c_void_p,
        ctypes.c_uint,
    ]
    system_parameters_info.restype = ctypes.c_int
    result = system_parameters_info(
        SPI_SETCURSORS,
        0,
        None,
        SPIF_UPDATEINIFILE | SPIF_SENDCHANGE,
    )
    if not result:
        error = ctypes.get_last_error()
        raise OSError(error, "Windows could not reload the cursor scheme")


def _broadcast_setting_change(setting):
    import ctypes

    send_message = ctypes.WinDLL("user32", use_last_error=True).SendMessageTimeoutW
    send_message.argtypes = [
        ctypes.c_void_p,
        ctypes.c_uint,
        ctypes.c_size_t,
        ctypes.c_wchar_p,
        ctypes.c_uint,
        ctypes.c_uint,
        ctypes.POINTER(ctypes.c_size_t),
    ]
    send_message.restype = ctypes.c_ssize_t
    message_result = ctypes.c_size_t()
    result = send_message(
        HWND_BROADCAST,
        WM_SETTINGCHANGE,
        0,
        setting,
        SMTO_ABORTIFHUNG,
        5000,
        ctypes.byref(message_result),
    )
    if not result:
        raise OSError(f"Windows did not acknowledge setting change '{setting}'")


def _restart_explorer():
    try:
        result = subprocess.run(
            ["taskkill", "/im", "explorer.exe"],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise OSError(f"Could not gracefully close Windows Explorer: {exc}") from exc

    if result.returncode:
        detail = (result.stderr or result.stdout).strip()
        raise OSError(
            "Could not gracefully close Windows Explorer"
            + (f": {detail}" if detail else "")
        )

    try:
        subprocess.Popen(
            ["explorer.exe"],
            creationflags=subprocess.CREATE_NO_WINDOW,
        )
    except OSError as exc:
        raise OSError(f"Explorer was closed but could not be restarted: {exc}") from exc
