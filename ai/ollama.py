import json
import os
import shutil
import subprocess
import tempfile
import threading
import time
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen

from ai.prompts import MODEL_PROFILES, build_system_prompt

OLLAMA_BASE_URL = "http://127.0.0.1:11434"
OLLAMA_INSTALLER_URL = "https://ollama.com/download/OllamaSetup.exe"
MODEL_LIST_TIMEOUT_SECONDS = 4
GENERATION_TIMEOUT_SECONDS = 180
MAX_USER_REQUEST_LENGTH = 2000
MAX_RECOMMENDED_SETTINGS = 12
MAX_RESPONSE_BYTES = 1_048_576
MAX_DOWNLOAD_LINE_BYTES = 65_536
MAX_INSTALLER_BYTES = 2 * 1024 * 1024 * 1024

_task_lock = threading.Lock()
_model_download = {
    "phase": "idle",
    "model": None,
    "status": "",
    "percent": None,
    "error": None,
}
_ollama_install = {
    "phase": "idle",
    "status": "",
    "percent": None,
    "error": None,
}
_ollama_process = None

RESPONSE_FORMAT = {
    "type": "object",
    "properties": {
        "tweak_ids": {
            "type": "array",
            "items": {"type": "string"},
            "maxItems": MAX_RECOMMENDED_SETTINGS,
            "uniqueItems": True,
        },
        "custom_values": {
            "type": "object",
            "additionalProperties": {"type": ["integer", "string"]},
        },
        "summary": {"type": "string", "minLength": 1, "maxLength": 300},
    },
    "required": ["tweak_ids", "custom_values", "summary"],
    "additionalProperties": False,
}


class OllamaError(RuntimeError):
    pass


class _RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None


def _ollama_executable():
    executable = shutil.which("ollama")
    if executable:
        return executable
    install_paths = []
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        install_paths.append(os.path.join(local_app_data, "Programs", "Ollama", "ollama.exe"))
    for root in (os.environ.get("ProgramFiles"), os.environ.get("ProgramFiles(x86)")):
        if root:
            install_paths.append(os.path.join(root, "Ollama", "ollama.exe"))
    for candidate in install_paths:
        if os.path.isfile(candidate):
            return candidate
    return None


def ollama_installed():
    return _ollama_executable() is not None


def start_server():
    """Start the installed local Ollama service when it is not already reachable."""
    global _ollama_process
    try:
        _request_json("/api/tags", timeout=0.5)
        return True
    except OllamaError:
        pass

    executable = _ollama_executable()
    if not executable:
        return False

    with _task_lock:
        if _ollama_process is None or _ollama_process.poll() is not None:
            creation_flags = getattr(subprocess, "CREATE_NO_WINDOW", 0)
            try:
                _ollama_process = subprocess.Popen(
                    [executable, "serve"],
                    stdin=subprocess.DEVNULL,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    creationflags=creation_flags,
                )
            except OSError as exc:
                raise OllamaError(f"Не удалось запустить Ollama: {exc}") from exc

    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        try:
            _request_json("/api/tags", timeout=0.5)
            return True
        except OllamaError:
            time.sleep(0.25)
    return False


def start_ollama_install():
    if os.name != "nt":
        raise OllamaError("Автоматическая установка Ollama поддерживается только в Windows")
    with _task_lock:
        if _ollama_install["phase"] == "downloading":
            return dict(_ollama_install)
        _ollama_install.update(
            phase="downloading",
            status="Скачиваем официальный установщик Ollama...",
            percent=0,
            error=None,
        )
    try:
        threading.Thread(target=_download_ollama_installer, daemon=True).start()
    except RuntimeError as exc:
        with _task_lock:
            _ollama_install.update(
                phase="error",
                status="Не удалось начать установку Ollama",
                error=str(exc),
            )
        raise OllamaError("Не удалось начать скачивание установщика Ollama") from exc
    return get_ollama_install_status()


def _download_ollama_installer():
    destination = None
    try:
        app_data = os.environ.get("LOCALAPPDATA")
        if not app_data:
            raise OllamaError("Не удалось определить папку AppData для загрузки Ollama")
        download_dir = os.path.join(app_data, "Configer", "downloads")
        os.makedirs(download_dir, exist_ok=True)
        descriptor, temporary_path = tempfile.mkstemp(
            prefix="OllamaSetup-",
            suffix=".part",
            dir=download_dir,
        )
        os.close(descriptor)
        destination = os.path.join(download_dir, "OllamaSetup.exe")
        request = Request(
            OLLAMA_INSTALLER_URL,
            headers={"User-Agent": "Configer"},
        )
        total = None
        with urlopen(request, timeout=30) as response, open(temporary_path, "wb") as target:
            content_length = response.headers.get("Content-Length")
            if content_length and content_length.isdigit():
                total = int(content_length)
                if total > MAX_INSTALLER_BYTES:
                    raise OllamaError("Размер установщика Ollama превышает допустимый предел")
            downloaded = 0
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                downloaded += len(chunk)
                if downloaded > MAX_INSTALLER_BYTES:
                    raise OllamaError("Размер установщика Ollama превышает допустимый предел")
                target.write(chunk)
                with _task_lock:
                    _ollama_install["percent"] = (
                        min(100, int(downloaded * 100 / total)) if total else None
                    )
        if not downloaded:
            raise OllamaError("Сервер Ollama вернул пустой установщик")
        os.replace(temporary_path, destination)
        with _task_lock:
            _ollama_install.update(
                phase="starting_installer",
                status="Запускаем установщик Ollama. Завершите установку в его окне.",
                percent=100,
            )
        subprocess.Popen(
            [destination],
            stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        with _task_lock:
            _ollama_install["phase"] = "installer_started"
    except (HTTPError, URLError, OSError, OllamaError) as exc:
        with _task_lock:
            _ollama_install.update(
                phase="error",
                status="Не удалось скачать или запустить Ollama",
                error=str(exc),
            )
    finally:
        if "temporary_path" in locals() and os.path.exists(temporary_path):
            try:
                os.remove(temporary_path)
            except OSError as exc:
                with _task_lock:
                    prior_error = _ollama_install["error"]
                    _ollama_install.update(
                        phase="error",
                        status="Не удалось удалить временный файл установщика Ollama",
                        error=(
                            f"{prior_error}; {exc}" if prior_error else str(exc)
                        ),
                    )


def get_ollama_install_status():
    with _task_lock:
        return dict(_ollama_install)


def start_model_download(profile_id):
    if not isinstance(profile_id, str) or profile_id not in MODEL_PROFILES:
        raise ValueError("Выберите одну из трёх доступных моделей")
    model = MODEL_PROFILES[profile_id]["model"]
    with _task_lock:
        if _model_download["phase"] in {"starting", "downloading"}:
            if _model_download["model"] == model:
                return dict(_model_download)
            raise OllamaError("Дождитесь завершения текущего скачивания модели")
        _model_download.update(
            phase="starting",
            model=model,
            status="Подготавливаем скачивание модели...",
            percent=None,
            error=None,
        )
    try:
        if model in list_models():
            result = {
                "phase": "completed",
                "model": model,
                "status": "Модель уже установлена",
                "percent": 100,
                "error": None,
            }
            with _task_lock:
                _model_download.update(result)
            return result
    except OllamaError as exc:
        try:
            server_started = start_server()
        except OllamaError as start_exc:
            with _task_lock:
                _model_download.update(
                    phase="error",
                    status="Не удалось запустить Ollama",
                    error=str(start_exc),
                )
            raise
        if not server_started:
            with _task_lock:
                _model_download.update(
                    phase="error",
                    status="Ollama не запущен",
                    error=str(exc),
                )
            raise OllamaError(
                "Ollama не запущен. Установите Ollama и проверьте подключение."
            ) from exc
    with _task_lock:
        _model_download.update(
            phase="downloading",
            model=model,
            status="Подключаемся к хранилищу моделей...",
            percent=0,
            error=None,
        )
    try:
        threading.Thread(target=_pull_model, args=(model,), daemon=True).start()
    except RuntimeError as exc:
        with _task_lock:
            _model_download.update(
                phase="error",
                status="Не удалось начать скачивание модели",
                error=str(exc),
            )
        raise OllamaError("Не удалось начать скачивание модели") from exc
    return get_model_download_status()


def _pull_model(model):
    try:
        request = Request(
            f"{OLLAMA_BASE_URL}/api/pull",
            data=json.dumps(
                {"model": model, "stream": True},
                ensure_ascii=False,
            ).encode("utf-8"),
            headers={
                "Accept": "application/x-ndjson",
                "Content-Type": "application/json",
            },
        )
        opener = build_opener(_RejectRedirects)
        received_success = False
        with opener.open(request, timeout=30) as response:
            while True:
                line = response.readline(MAX_DOWNLOAD_LINE_BYTES + 1)
                if not line:
                    break
                if len(line) > MAX_DOWNLOAD_LINE_BYTES:
                    raise OllamaError("Ответ Ollama о скачивании слишком большой")
                try:
                    update = json.loads(line.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                    raise OllamaError("Ollama вернул неверный статус скачивания") from exc
                if not isinstance(update, dict):
                    raise OllamaError("Ollama вернул неверный статус скачивания")
                if update.get("error"):
                    raise OllamaError(f"Ollama: {update['error']}")
                status = update.get("status")
                if status is not None and not isinstance(status, str):
                    raise OllamaError("Ollama вернул неверный статус скачивания")
                received_success = received_success or status == "success"
                total = update.get("total")
                completed = update.get("completed")
                percent = None
                if (
                    type(total) is int
                    and type(completed) is int
                    and total > 0
                    and completed >= 0
                ):
                    percent = min(100, int(completed * 100 / total))
                with _task_lock:
                    _model_download["status"] = status or "Скачиваем модель..."
                    _model_download["percent"] = percent
        if not received_success:
            raise OllamaError("Ollama завершил скачивание без подтверждения успеха")
        with _task_lock:
            _model_download.update(
                phase="completed",
                model=model,
                status="Модель скачана и готова к запуску",
                percent=100,
            )
    except (HTTPError, URLError, OSError, OllamaError) as exc:
        with _task_lock:
            _model_download.update(
                phase="error",
                status="Не удалось скачать модель",
                error=str(exc),
            )


def get_model_download_status():
    with _task_lock:
        return dict(_model_download)


def _request_json(endpoint, payload=None, timeout=MODEL_LIST_TIMEOUT_SECONDS):
    url = f"{OLLAMA_BASE_URL}{endpoint}"
    data = None
    headers = {"Accept": "application/json"}
    if payload is not None:
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    request = Request(url, data=data, headers=headers)
    try:
        opener = build_opener(_RejectRedirects)
        with opener.open(request, timeout=timeout) as response:
            response_body = response.read(MAX_RESPONSE_BYTES + 1)
        if len(response_body) > MAX_RESPONSE_BYTES:
            raise OllamaError("Ответ Ollama превышает допустимый размер")
        result = json.loads(response_body.decode("utf-8"))
    except HTTPError as exc:
        detail = exc.read(1024).decode("utf-8", errors="replace").strip()
        raise OllamaError(
            f"Ollama вернул HTTP {exc.code}"
            + (f": {detail}" if detail else "")
        ) from exc
    except (URLError, TimeoutError, OSError) as exc:
        raise OllamaError(
            "Не удалось подключиться к локальному Ollama. Запустите Ollama "
            "и повторите попытку."
        ) from exc
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise OllamaError("Ollama вернул некорректный JSON") from exc
    if not isinstance(result, dict):
        raise OllamaError("Ollama вернул ответ неверного формата")
    if result.get("error"):
        raise OllamaError(f"Ollama: {result['error']}")
    return result


def list_models():
    response = _request_json("/api/tags")
    models = response.get("models")
    if not isinstance(models, list):
        raise OllamaError("Ollama вернул неверный список моделей")
    names = []
    for item in models:
        if not isinstance(item, dict):
            continue
        name = item.get("name")
        if isinstance(name, str) and name and name not in names:
            names.append(name)
    return names


def recommend_settings(user_request, profile_id, available_settings, language="ru"):
    if not isinstance(user_request, str) or not user_request.strip():
        raise ValueError("Опишите, какие настройки вы хотите изменить")
    if len(user_request) > MAX_USER_REQUEST_LENGTH:
        raise ValueError(
            f"Запрос не должен превышать {MAX_USER_REQUEST_LENGTH} символов"
        )
    if not isinstance(profile_id, str) or profile_id not in MODEL_PROFILES:
        raise ValueError("Выберите одну из трёх доступных моделей")
    if not isinstance(language, str) or language not in {"ru", "en"}:
        raise ValueError("Language must be 'ru' or 'en'")

    profile = MODEL_PROFILES[profile_id]
    installed_models = list_models()
    if profile["model"] not in installed_models:
        raise OllamaError(
            f"Модель {profile['model']} не установлена. Установите её командой: "
            f"ollama pull {profile['model']}"
        )

    payload = {
        "model": profile["model"],
        "stream": False,
        "format": RESPONSE_FORMAT,
        "options": {
            "temperature": 0.1,
            "num_predict": 512,
        },
        "messages": [
            {
                "role": "system",
                "content": build_system_prompt(
                    profile_id,
                    available_settings,
                    language,
                ),
            },
            {
                "role": "user",
                "content": user_request.strip(),
            },
        ],
    }
    response = _request_json(
        "/api/chat",
        payload,
        timeout=GENERATION_TIMEOUT_SECONDS,
    )
    message = response.get("message")
    if not isinstance(message, dict) or not isinstance(message.get("content"), str):
        raise OllamaError("Модель вернула ответ неверного формата")
    try:
        result = json.loads(message["content"])
    except json.JSONDecodeError as exc:
        raise OllamaError("Модель не вернула корректный JSON-план") from exc
    if not isinstance(result, dict) or set(result) != {
        "tweak_ids",
        "custom_values",
        "summary",
    }:
        raise OllamaError("Модель вернула план с неверной структурой")
    return result
