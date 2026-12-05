"""SSRF-safe, DNS-pinned, HMAC-signed webhook client (design.md §4.3, NFR-3)."""
from __future__ import annotations

import hashlib
import hmac
import ipaddress
import json
import socket
import time
from urllib.parse import urlparse

import httpx

from .. import config


class WebhookError(Exception):
    def __init__(self, kind: str, message: str):
        super().__init__(message)
        self.kind = kind  # FAILED_TIMEOUT | FAILED_UPSTREAM | FAILED_SCHEMA


def sign(secret: str, timestamp: str, raw_body: str) -> str:
    digest = hmac.new(secret.encode(), f"{timestamp}.{raw_body}".encode(), hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_signature(secret: str, timestamp: str, raw_body: str, signature: str) -> bool:
    try:
        if abs(time.time() - int(timestamp)) > config.HMAC_REPLAY_WINDOW_S:
            return False
    except ValueError:
        return False
    return hmac.compare_digest(sign(secret, timestamp, raw_body), signature)


def _is_public(ip: ipaddress._BaseAddress) -> bool:
    return not (ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast or ip.is_reserved or ip.is_unspecified)


def resolve_and_validate(url: str) -> tuple[str, str, int, str]:
    """Return (scheme, validated_ip, port, hostname). Raises WebhookError on unsafe targets."""
    u = urlparse(url)
    local_ok = config.ALLOW_LOCAL_WEBHOOKS and config.APP_ENV == "development"
    if u.scheme != "https" and not (local_ok and u.scheme == "http"):
        raise WebhookError("FAILED_UPSTREAM", "Webhook must use https://")
    if not u.hostname:
        raise WebhookError("FAILED_UPSTREAM", "Invalid webhook URL")
    port = u.port or (443 if u.scheme == "https" else 80)
    try:
        infos = socket.getaddrinfo(u.hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as e:
        raise WebhookError("FAILED_UPSTREAM", f"DNS resolution failed: {e}")
    ips = [ipaddress.ip_address(i[4][0]) for i in infos]
    if not local_ok and not all(_is_public(ip) for ip in ips):
        raise WebhookError("FAILED_UPSTREAM", "Webhook resolves to a non-public address (blocked by SSRF guard)")
    return u.scheme, str(ips[0]), port, u.hostname


async def call_webhook(url: str, secret: str, run_id: str, body: dict) -> dict:
    scheme, ip, port, host = resolve_and_validate(url)
    u = urlparse(url)
    ip_host = f"[{ip}]" if ":" in ip else ip
    pinned = f"{scheme}://{ip_host}:{port}{u.path or '/'}" + (f"?{u.query}" if u.query else "")
    raw = json.dumps(body, ensure_ascii=False, separators=(",", ":"))
    ts = str(int(time.time()))
    headers = {
        "Content-Type": "application/json", "Host": host if not u.port else f"{host}:{u.port}",
        "X-kedAI-Run-Id": run_id, "X-kedAI-Timestamp": ts, "X-kedAI-Signature": sign(secret, ts, raw),
    }
    ext = {"sni_hostname": host} if scheme == "https" else {}
    try:
        async with httpx.AsyncClient(follow_redirects=False, timeout=config.WEBHOOK_TIMEOUT_S, verify=True) as client:
            async with client.stream("POST", pinned, content=raw.encode(), headers=headers, extensions=ext) as resp:
                if resp.status_code != 200:
                    raise WebhookError("FAILED_UPSTREAM", f"Webhook returned HTTP {resp.status_code}")
                buf = bytearray()
                async for chunk in resp.aiter_bytes():
                    buf.extend(chunk)
                    if len(buf) > config.WEBHOOK_MAX_BYTES:
                        raise WebhookError("FAILED_UPSTREAM", "Webhook response exceeded 1 MB")
    except httpx.TimeoutException:
        raise WebhookError("FAILED_TIMEOUT", f"Webhook timed out after {config.WEBHOOK_TIMEOUT_S:.0f}s")
    except httpx.HTTPError as e:
        raise WebhookError("FAILED_UPSTREAM", f"Webhook unreachable: {type(e).__name__}")
    try:
        data = json.loads(bytes(buf))
    except ValueError:
        raise WebhookError("FAILED_SCHEMA", "Webhook returned invalid JSON")
    if data.get("status") != "ok" or "output" not in data:
        raise WebhookError("FAILED_UPSTREAM", "Webhook reported an error")
    return data
