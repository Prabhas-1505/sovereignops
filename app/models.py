from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal, Optional
from uuid import uuid4

from pydantic import BaseModel, Field


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class EvidenceRegion(BaseModel):
    id: str = Field(default_factory=lambda: f"ev-{uuid4().hex[:10]}")
    document_id: str
    document_name: str
    page: int = 1
    text: str
    bbox: list[float] = Field(default_factory=lambda: [0.06, 0.10, 0.88, 0.10])
    confidence: float = 1.0
    kind: Literal["text", "table", "image", "drawing", "calculation"] = "text"


class DocumentRecord(BaseModel):
    id: str = Field(default_factory=lambda: f"doc-{uuid4().hex[:10]}")
    name: str
    path: str
    media_type: str
    category: str
    classification: str = "INTERNAL"
    size_bytes: int
    sha256: str
    text: str = ""
    regions: list[EvidenceRegion] = Field(default_factory=list)
    equipment_tags: list[str] = Field(default_factory=list)
    parser: str
    parser_confidence: float = 1.0
    indexed_at: str = Field(default_factory=utc_now)


class RouteDecision(BaseModel):
    id: str = Field(default_factory=lambda: f"route-{uuid4().hex[:8]}")
    task_type: str
    selected_profile: str
    preferred_model: str
    active_executor: str
    reasons: list[str]
    score: float
    runtime_status: Literal["ready", "fallback", "unavailable"] = "fallback"


class AgentStep(BaseModel):
    id: str = Field(default_factory=lambda: f"step-{uuid4().hex[:8]}")
    title: str
    detail: str
    status: Literal["pending", "running", "completed", "blocked"] = "completed"
    tool: Optional[str] = None
    duration_ms: int = 0
    requires_approval: bool = False


class Finding(BaseModel):
    id: str = Field(default_factory=lambda: f"finding-{uuid4().hex[:8]}")
    title: str
    severity: Literal["critical", "high", "medium", "low", "info"]
    observation: str
    recommendation: str
    equipment_tag: str
    confidence: float
    evidence_ids: list[str]
    supported: bool = True


class ArtifactRecord(BaseModel):
    id: str = Field(default_factory=lambda: f"artifact-{uuid4().hex[:8]}")
    name: str
    kind: str
    description: str
    size_bytes: int
    sha256: str
    download_url: str


class RunResult(BaseModel):
    id: str = Field(default_factory=lambda: f"run-{uuid4().hex[:10]}")
    title: str = "P-101 inspection-to-approval workflow"
    status: Literal["queued", "running", "completed", "failed"] = "completed"
    started_at: str = Field(default_factory=utc_now)
    completed_at: str = Field(default_factory=utc_now)
    summary: str
    routes: list[RouteDecision]
    steps: list[AgentStep]
    findings: list[Finding]
    evidence: list[EvidenceRegion]
    artifacts: list[ArtifactRecord]
    metrics: dict[str, Any]
    sandbox: dict[str, Any]


class WorkspaceState(BaseModel):
    workspace_id: str = "mrpl-demo"
    documents: list[DocumentRecord] = Field(default_factory=list)
    runs: list[RunResult] = Field(default_factory=list)
    audit_events: list[dict[str, Any]] = Field(default_factory=list)
    created_at: str = Field(default_factory=utc_now)
    updated_at: str = Field(default_factory=utc_now)
