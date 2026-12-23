#!/usr/bin/env python3
"""Reference external client for the Muse Space integration mailbox.

Uses only the GitHub Contents API with the external app's own scoped token
(env GITHUB_TOKEN, fine-grained PAT limited to the mailbox repo). It never
touches Muse credentials. Offline envelope validation is importable for tests.
"""
import base64
import json
import os
import re
import sys
import urllib.request
from datetime import datetime, timezone

PROTOCOL = "muse-integration/1"
ALLOWED_OPERATIONS = {"record.upsert", "record.delete", "snapshot.request", "health.ping"}
_ID_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_.:-]{2,127}$")


def _parse_ts(value):
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def validate_command(cmd, *, allowed_origins, now=None):
    """Return list of rejection reasons; empty means acceptable envelope."""
    now = now or datetime.now(timezone.utc)
    errors = []
    for field in ("commandId", "origin", "identity", "operation",
                  "payload", "expectedRevision", "createdAt", "expiresAt",
                  "idempotencyKey"):
        if field not in cmd:
            errors.append(f"missing {field}")
    if errors:
        return errors
    if not _ID_RE.match(str(cmd["commandId"])):
        errors.append("invalid commandId")
    if cmd["origin"] not in allowed_origins:
        errors.append("unauthorised origin")
    if cmd["operation"] not in ALLOWED_OPERATIONS:
        errors.append("unknown operation")
    if not isinstance(cmd["payload"], dict):
        errors.append("payload must be an object")
    if cmd["expectedRevision"] is not None and not isinstance(cmd["expectedRevision"], int):
        errors.append("expectedRevision must be int or null")
    try:
        if _parse_ts(cmd["expiresAt"]) <= now:
            errors.append("expired")
        if _parse_ts(cmd["createdAt"]) > _parse_ts(cmd["expiresAt"]):
            errors.append("createdAt after expiresAt")
    except (ValueError, AttributeError):
        errors.append("invalid timestamps")
    if len(json.dumps(cmd)) > 65536:
        errors.append("command too large")
    return errors


def make_command(*, commandId, origin, identity, operation, payload,
                 expectedRevision, ttl_seconds=3600, now=None):
    now = now or datetime.now(timezone.utc)
    from datetime import timedelta
    fmt = lambda d: d.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "commandId": commandId,
        "origin": origin,
        "identity": identity,
        "operation": operation,
        "payload": payload,
        "expectedRevision": expectedRevision,
        "createdAt": fmt(now),
        "expiresAt": fmt(now + timedelta(seconds=ttl_seconds)),
        "idempotencyKey": f"{origin}:{commandId}",
    }


class Mailbox:
    def __init__(self, owner, repo, token=None, branch="main"):
        self.owner, self.repo, self.branch = owner, repo, branch
        self.token = token or os.environ["GITHUB_TOKEN"]

    def _request(self, method, path, body=None):
        req = urllib.request.Request(
            f"https://api.github.com/repos/{self.owner}/{self.repo}/contents/{path}",
            method=method,
            data=json.dumps(body).encode() if body else None,
            headers={"Authorization": f"Bearer {self.token}",
                     "Accept": "application/vnd.github+json",
                     "Content-Type": "application/json"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            return json.loads(resp.read())

    def put_json(self, path, obj, message):
        return self._request("PUT", path, {
            "message": message, "branch": self.branch,
            "content": base64.b64encode(json.dumps(obj, indent=2).encode()).decode()})

    def get_json(self, path):
        data = self._request("GET", f"{path}?ref={self.branch}")
        return json.loads(base64.b64decode(data["content"]))

    def send_command(self, cmd):
        return self.put_json(f"hook/inbox/{cmd['commandId']}.json", cmd,
                             f"integration command {cmd['commandId']}")

    def read_ack(self, commandId):
        return self.get_json(f"hook/acks/{commandId}.json")


if __name__ == "__main__":
    owner, repo = sys.argv[1], sys.argv[2]
    cmd = make_command(commandId=sys.argv[3], origin="demo-client",
                       identity=os.environ.get("GITHUB_IDENTITY", "demo-client"),
                       operation="health.ping", payload={}, expectedRevision=None)
    print(Mailbox(owner, repo).send_command(cmd)["commit"]["sha"])
