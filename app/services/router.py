from __future__ import annotations

import json
import os
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Any

from app.models import RouteDecision


@dataclass(frozen=True)
class ModelProfile:
    task_type: str
    label: str
    preferred_model: str
    capabilities: tuple[str, ...]
    quality: float
    resource_fit: float


class ModelRouter:
    def __init__(self) -> None:
        self.base_url = os.getenv("OLLAMA_BASE_URL", "http://127.0.0.1:11434").rstrip("/")
        self.profiles = {
            "document_vision": ModelProfile(
                "document_vision",
                "Vision document specialist",
                os.getenv("SOVEREIGNOPS_VISION_MODEL", "qwen3-vl:8b"),
                ("image", "ocr-review", "drawing"),
                0.93,
                0.87,
            ),
            "grounded_reasoning": ModelProfile(
                "grounded_reasoning",
                "Grounded reasoning specialist",
                os.getenv("SOVEREIGNOPS_REASONING_MODEL", "qwen3:8b"),
                ("reasoning", "tool-use", "structured-output"),
                0.91,
                0.92,
            ),
            "code_analysis": ModelProfile(
                "code_analysis",
                "Code and calculation specialist",
                os.getenv("SOVEREIGNOPS_CODE_MODEL", "qwen2.5-coder:7b"),
                ("code", "csv", "verification"),
                0.90,
                0.94,
            ),
        }

    def route(self, task_type: str, modalities: list[str]) -> RouteDecision:
        profile = self.profiles[task_type]
        available = self.available_models()
        preferred_ready = any(
            model == profile.preferred_model or model.startswith(f"{profile.preferred_model}:")
            for model in available
        )
        capability_fit = 1.0 if any(item in profile.capabilities for item in modalities) else 0.82
        score = 0.40 * capability_fit + 0.35 * profile.quality + 0.25 * profile.resource_fit
        reasons = [
            f"Capability match: {', '.join(modalities)}",
            f"Resource-fit score: {profile.resource_fit:.2f}",
            "Approved for local-only execution",
        ]
        if preferred_ready:
            executor = profile.preferred_model
            status = "ready"
            reasons.append("Preferred model is installed in the local runtime")
        else:
            executor = self._fallback_executor(task_type)
            status = "fallback"
            reasons.append("Preferred model not installed; auditable deterministic fallback activated")
        return RouteDecision(
            task_type=task_type,
            selected_profile=profile.label,
            preferred_model=profile.preferred_model,
            active_executor=executor,
            reasons=reasons,
            score=round(score, 3),
            runtime_status=status,
        )

    def registry(self) -> list[dict[str, Any]]:
        available = self.available_models()
        records = []
        for profile in self.profiles.values():
            installed = profile.preferred_model in available
            records.append(
                {
                    "task_type": profile.task_type,
                    "profile": profile.label,
                    "preferred_model": profile.preferred_model,
                    "capabilities": profile.capabilities,
                    "installed": installed,
                    "fallback": self._fallback_executor(profile.task_type),
                }
            )
        return records

    def available_models(self) -> list[str]:
        try:
            request = urllib.request.Request(f"{self.base_url}/api/tags", method="GET")
            with urllib.request.urlopen(request, timeout=0.35) as response:
                payload = json.loads(response.read().decode())
            return [item["name"] for item in payload.get("models", [])]
        except (OSError, ValueError, urllib.error.URLError):
            return []

    @staticmethod
    def _fallback_executor(task_type: str) -> str:
        return {
            "document_vision": "Tesseract + PyMuPDF local pipeline",
            "grounded_reasoning": "Evidence rules + deterministic verifier",
            "code_analysis": "Restricted local Python runner",
        }[task_type]

