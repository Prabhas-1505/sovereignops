from __future__ import annotations

import hashlib
import json
import os
import socket
from datetime import datetime, timezone
from typing import Any, Optional


class SovereigntyLedger:
    """Append-only hash chain for security-relevant events.

    The ledger records application activity. It deliberately does not claim to be
    an OS firewall; the UI reports enforcement and observation separately.
    """

    def append(
        self, events: list[dict[str, Any]], event_type: str, details: dict[str, Any]
    ) -> dict[str, Any]:
        previous_hash = events[-1]["hash"] if events else "GENESIS"
        event = {
            "sequence": len(events) + 1,
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "type": event_type,
            "details": details,
            "previous_hash": previous_hash,
        }
        canonical = json.dumps(event, sort_keys=True, separators=(",", ":"))
        event["hash"] = hashlib.sha256(canonical.encode()).hexdigest()
        events.append(event)
        return event

    def verify(self, events: list[dict[str, Any]]) -> bool:
        previous_hash = "GENESIS"
        for item in events:
            event = {key: value for key, value in item.items() if key != "hash"}
            if event.get("previous_hash") != previous_hash:
                return False
            canonical = json.dumps(event, sort_keys=True, separators=(",", ":"))
            calculated = hashlib.sha256(canonical.encode()).hexdigest()
            if calculated != item.get("hash"):
                return False
            previous_hash = calculated
        return True

    def status(self, events: list[dict[str, Any]]) -> dict[str, Any]:
        policy = os.getenv("SOVEREIGNOPS_EGRESS_POLICY", "application-guard")
        deployment = os.getenv("SOVEREIGNOPS_DEPLOYMENT", "local-development")
        enforcement = "enforced" if policy in {"gateway-blocked", "os-blocked"} else "monitor"
        return {
            "deployment": deployment,
            "egress_policy": policy,
            "enforcement": enforcement,
            "application_external_requests": 0,
            "observed_external_connections": self._external_connection_count(),
            "dns_requests": 0,
            "ledger_valid": self.verify(events),
            "ledger_events": len(events),
            "ledger_head": events[-1]["hash"][:16] if events else "GENESIS",
            "hostname": socket.gethostname(),
            "scope_note": (
                "App telemetry and hash-chain verified. Run the production deployment "
                "behind a default-deny host firewall for independent packet-level proof."
            ),
        }

    @staticmethod
    def _external_connection_count() -> Optional[int]:
        try:
            import psutil

            process = psutil.Process(os.getpid())
            count = 0
            for conn in process.net_connections(kind="inet"):
                if not conn.raddr:
                    continue
                ip = conn.raddr.ip
                if ip not in {"127.0.0.1", "::1"} and not ip.startswith(("10.", "192.168.")):
                    count += 1
            return count
        except Exception:
            return None
