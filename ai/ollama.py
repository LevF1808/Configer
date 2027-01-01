import json
from urllib.error import HTTPError, URLError
from urllib.request import HTTPRedirectHandler, Request, build_opener

from ai.prompts import MODEL_PROFILES, build_system_prompt

OLLAMA_BASE_URL = "http://127.0.0.1:11434"
MODEL_LIST_TIMEOUT_SECONDS = 4
GENERATION_TIMEOUT_SECONDS = 180
MAX_USER_REQUEST_LENGTH = 2000
MAX_RECOMMENDED_SETTINGS = 12
MAX_RESPONSE_BYTES = 1_048_576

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


def recommend_settings(user_request, profile_id, available_settings):
    if not isinstance(user_request, str) or not user_request.strip():
        raise ValueError("Опишите, какие настройки вы хотите изменить")
    if len(user_request) > MAX_USER_REQUEST_LENGTH:
        raise ValueError(
            f"Запрос не должен превышать {MAX_USER_REQUEST_LENGTH} символов"
        )
    if not isinstance(profile_id, str) or profile_id not in MODEL_PROFILES:
        raise ValueError("Выберите одну из трёх доступных моделей")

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
                "content": build_system_prompt(profile_id, available_settings),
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
