import ctypes
import os
from pathlib import Path


SPI_GETDESKWALLPAPER = 0x0073
SPI_SETDESKWALLPAPER = 0x0014
SPIF_UPDATEINIFILE = 0x0001
SPIF_SENDCHANGE = 0x0002
SUPPORTED_EXTENSIONS = {".bmp", ".jpeg", ".jpg", ".png"}


def validate_wallpaper(path):
    image_path = Path(path)
    if image_path.suffix.lower() not in SUPPORTED_EXTENSIONS:
        raise ValueError("Выберите изображение в формате BMP, JPEG или PNG")
    if not image_path.is_file():
        raise ValueError("Файл обоев не найден")
    return str(image_path.resolve())


def get_wallpaper():
    _ensure_windows()
    buffer = ctypes.create_unicode_buffer(32768)
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    system_parameters_info = user32.SystemParametersInfoW
    system_parameters_info.argtypes = [
        ctypes.c_uint,
        ctypes.c_uint,
        ctypes.c_void_p,
        ctypes.c_uint,
    ]
    system_parameters_info.restype = ctypes.c_int
    result = system_parameters_info(
        SPI_GETDESKWALLPAPER,
        len(buffer),
        ctypes.cast(buffer, ctypes.c_void_p),
        0,
    )
    if not result:
        raise ctypes.WinError(ctypes.get_last_error())
    return buffer.value


def set_wallpaper(path):
    _ensure_windows()
    image_path = validate_wallpaper(path) if path else None
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    system_parameters_info = user32.SystemParametersInfoW
    system_parameters_info.argtypes = [
        ctypes.c_uint,
        ctypes.c_uint,
        ctypes.c_void_p,
        ctypes.c_uint,
    ]
    system_parameters_info.restype = ctypes.c_int
    path_buffer = ctypes.create_unicode_buffer(image_path) if image_path else None
    result = system_parameters_info(
        SPI_SETDESKWALLPAPER,
        0,
        ctypes.cast(path_buffer, ctypes.c_void_p) if path_buffer else None,
        SPIF_UPDATEINIFILE | SPIF_SENDCHANGE,
    )
    if not result:
        raise ctypes.WinError(ctypes.get_last_error())


def _ensure_windows():
    if os.name != "nt":
        raise OSError("Changing the desktop wallpaper is supported only on Windows")
