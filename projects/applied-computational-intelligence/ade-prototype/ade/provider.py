from __future__ import annotations
import json, os, urllib.request, urllib.error

class ProviderError(RuntimeError):
    pass

def complete_json(system: str, prompt: str) -> dict:
    """Call an OpenAI-compatible chat-completions endpoint using environment config."""
    base = os.environ.get("ADE_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.environ.get("ADE_MODEL")
    key = os.environ.get("ADE_API_KEY") or os.environ.get("OPENAI_API_KEY")
    if not model or not key:
        raise ProviderError("Set ADE_MODEL and ADE_API_KEY (or OPENAI_API_KEY); credentials are never read from task files.")
    payload = {"model": model, "temperature": 0, "response_format": {"type": "json_object"},
               "messages": [{"role":"system","content":system},{"role":"user","content":prompt}]}
    req = urllib.request.Request(base + "/chat/completions", data=json.dumps(payload).encode(),
        headers={"Authorization":"Bearer " + key, "Content-Type":"application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=90) as response:
            data = json.loads(response.read())
        content = data["choices"][0]["message"]["content"]
        result = json.loads(content)
    except (urllib.error.URLError, TimeoutError, KeyError, IndexError, TypeError, json.JSONDecodeError) as exc:
        raise ProviderError(f"Provider request or response failed: {exc}") from exc
    if not isinstance(result, dict):
        raise ProviderError("Provider response must be a JSON object")
    return result
