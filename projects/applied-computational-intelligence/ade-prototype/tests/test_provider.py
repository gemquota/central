import json
import urllib.request

import pytest

from ade.provider import ProviderError, complete_json


def test_provider_requires_credentials(monkeypatch):
    monkeypatch.delenv("ADE_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    monkeypatch.delenv("ADE_MODEL", raising=False)
    with pytest.raises(ProviderError, match="Set ADE_MODEL and ADE_API_KEY"):
        complete_json("system", "prompt")


def test_provider_sends_openai_compatible_json_request(monkeypatch):
    monkeypatch.setenv("ADE_API_KEY", "test-key")
    monkeypatch.setenv("ADE_MODEL", "test-model")
    monkeypatch.setenv("ADE_BASE_URL", "https://provider.example/v1/")
    captured = {}

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return json.dumps({
                "choices": [{"message": {"content": json.dumps({"ok": True, "answer": 42})}}]
            }).encode()

    def fake_urlopen(request, timeout):
        captured["url"] = request.full_url
        captured["headers"] = request.headers
        captured["payload"] = json.loads(request.data)
        captured["timeout"] = timeout
        return Response()

    monkeypatch.setattr(urllib.request, "urlopen", fake_urlopen)
    result = complete_json("system instruction", "user prompt")

    assert result == {"ok": True, "answer": 42}
    assert captured["url"] == "https://provider.example/v1/chat/completions"
    assert captured["headers"]["Authorization"] == "Bearer test-key"
    assert captured["payload"]["model"] == "test-model"
    assert captured["payload"]["temperature"] == 0
    assert captured["payload"]["response_format"] == {"type": "json_object"}
    assert captured["payload"]["messages"] == [
        {"role": "system", "content": "system instruction"},
        {"role": "user", "content": "user prompt"},
    ]
    assert captured["timeout"] == 90


def test_provider_rejects_non_object_json_response(monkeypatch):
    monkeypatch.setenv("ADE_API_KEY", "test-key")
    monkeypatch.setenv("ADE_MODEL", "test-model")

    class Response:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def read(self):
            return json.dumps({
                "choices": [{"message": {"content": json.dumps(["not", "an", "object"])}}]
            }).encode()

    monkeypatch.setattr(urllib.request, "urlopen", lambda *args, **kwargs: Response())
    with pytest.raises(ProviderError, match="JSON object"):
        complete_json("system", "prompt")
