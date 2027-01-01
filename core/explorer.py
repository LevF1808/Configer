import base64
import json
import shutil
import subprocess

FOLDER_IDS = ("desktop", "documents", "downloads", "music", "pictures", "videos")
QUICK_ACCESS_CLSID = "shell:::{679F85CB-0220-4080-B29B-5540CC05AAB6}"

_FOLDER_MAP = r"""
$folderMap = @(
    @{ id = 'desktop'; token = 'shell:Desktop' },
    @{ id = 'documents'; token = 'shell:Personal' },
    @{ id = 'downloads'; token = 'shell:Downloads' },
    @{ id = 'music'; token = 'shell:My Music' },
    @{ id = 'pictures'; token = 'shell:My Pictures' },
    @{ id = 'videos'; token = 'shell:My Video' }
)
"""

_COMMON_SCRIPT = r"""
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
$shell = New-Object -ComObject Shell.Application
$quickAccess = $shell.Namespace('__QUICK_ACCESS_CLSID__')
if ($null -eq $quickAccess) {
    throw 'Не удалось открыть «Быстрый доступ» проводника.'
}
__FOLDER_MAP__

function Test-PinnedFolder([string]$path) {
    foreach ($item in $quickAccess.Items()) {
        if (
            $item.Path -and
            [string]::Equals(
                $item.Path,
                $path,
                [System.StringComparison]::OrdinalIgnoreCase
            )
        ) {
            return $true
        }
    }
    return $false
}
"""

_GET_SCRIPT = (
    (_COMMON_SCRIPT + r"""
$result = [System.Collections.Generic.List[string]]::new()
foreach ($entry in $folderMap) {
    $folder = $shell.Namespace($entry.token)
    if ($null -eq $folder -or [string]::IsNullOrWhiteSpace($folder.Self.Path)) {
        throw "Не удалось определить путь папки: $($entry.id)"
    }
    if (Test-PinnedFolder $folder.Self.Path) {
        $result.Add($entry.id)
    }
}
""")
    .replace("__QUICK_ACCESS_CLSID__", QUICK_ACCESS_CLSID)
    .replace("__FOLDER_MAP__", _FOLDER_MAP)
    + "[Console]::Out.Write((ConvertTo-Json -InputObject $result.ToArray() -Compress))"
)

_SET_SCRIPT = (
    (_COMMON_SCRIPT + r"""
$desiredIds = __DESIRED_IDS__
$validIds = @($folderMap | ForEach-Object { $_.id })
foreach ($id in $desiredIds) {
    if ($id -notin $validIds) {
        throw "Неизвестная папка быстрого доступа: $id"
    }
}

foreach ($entry in $folderMap) {
    $folder = $shell.Namespace($entry.token)
    if ($null -eq $folder -or [string]::IsNullOrWhiteSpace($folder.Self.Path)) {
        throw "Не удалось определить путь папки: $($entry.id)"
    }
    $isPinned = Test-PinnedFolder $folder.Self.Path
    if ($entry.id -in $desiredIds -and -not $isPinned) {
        [void]$folder.Self.InvokeVerb('pintohome')
    } elseif ($entry.id -notin $desiredIds -and $isPinned) {
        $pinnedItem = $null
        foreach ($item in $quickAccess.Items()) {
            if (
                $item.Path -and
                [string]::Equals(
                    $item.Path,
                    $folder.Self.Path,
                    [System.StringComparison]::OrdinalIgnoreCase
                )
            ) {
                $pinnedItem = $item
                break
            }
        }
        if ($null -eq $pinnedItem) {
            throw "Не удалось найти закреплённую папку: $($entry.id)"
        }
        [void]$pinnedItem.InvokeVerb('unpinfromhome')
    }
}

Start-Sleep -Milliseconds 200
$quickAccess = $shell.Namespace('__QUICK_ACCESS_CLSID__')
$result = [System.Collections.Generic.List[string]]::new()
foreach ($entry in $folderMap) {
    $folder = $shell.Namespace($entry.token)
    if (Test-PinnedFolder $folder.Self.Path) {
        $result.Add($entry.id)
    }
}
""")
    .replace("__QUICK_ACCESS_CLSID__", QUICK_ACCESS_CLSID)
    .replace("__FOLDER_MAP__", _FOLDER_MAP)
    + "[Console]::Out.Write((ConvertTo-Json -InputObject $result.ToArray() -Compress))"
)


def validate_folder_ids(folder_ids):
    if (
        not isinstance(folder_ids, list)
        or any(
            type(folder_id) is not str or folder_id not in FOLDER_IDS
            for folder_id in folder_ids
        )
        or len(folder_ids) != len(set(folder_ids))
    ):
        raise ValueError("Выбран неверный список папок быстрого доступа")
    return folder_ids


def get_pinned_folder_ids():
    return _parse_folder_response(_run_powershell(_GET_SCRIPT))


def set_pinned_folder_ids(folder_ids):
    desired_ids = validate_folder_ids(folder_ids)
    desired_literal = (
        "@(" + ", ".join(f"'{folder_id}'" for folder_id in desired_ids) + ")"
    )
    script = _SET_SCRIPT.replace("__DESIRED_IDS__", desired_literal)
    applied_ids = _parse_folder_response(_run_powershell(script))
    if set(applied_ids) != set(desired_ids):
        raise OSError("Windows не применила выбранные папки быстрого доступа")


def _parse_folder_response(output):
    try:
        result = json.loads(output)
    except json.JSONDecodeError as exc:
        raise OSError(
            "Windows вернула неверный список папок быстрого доступа"
        ) from exc
    return validate_folder_ids(result)


def _run_powershell(script):
    powershell = shutil.which("powershell.exe")
    if not powershell:
        raise OSError("Не найден Windows PowerShell (powershell.exe)")
    encoded_script = base64.b64encode(script.encode("utf-16le")).decode("ascii")
    try:
        result = subprocess.run(
            [
                powershell,
                "-NoLogo",
                "-NoProfile",
                "-NonInteractive",
                "-STA",
                "-EncodedCommand",
                encoded_script,
            ],
            capture_output=True,
            encoding="utf-8",
            errors="replace",
            text=True,
            timeout=30,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
            check=False,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        raise OSError("Не удалось выполнить команду проводника Windows") from exc
    if result.returncode:
        detail = result.stderr.strip()
        raise OSError(
            "Не удалось изменить папки быстрого доступа"
            + (f": {detail}" if detail else "")
        )
    return result.stdout.strip()
