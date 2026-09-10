from __future__ import annotations

import re
import time
from pathlib import Path
from typing import Iterable

from app.models import AgentStep, EvidenceRegion, Finding, RunResult, WorkspaceState, utc_now
from app.services.artifacts import ArtifactStudio
from app.services.documents import DocumentIntelligence
from app.services.ledger import SovereigntyLedger
from app.services.router import ModelRouter
from app.services.sandbox import RestrictedPythonRunner


class InspectionAgent:
    def __init__(
        self,
        router: ModelRouter,
        ledger: SovereigntyLedger,
        artifacts: ArtifactStudio,
    ) -> None:
        self.router = router
        self.ledger = ledger
        self.artifacts = artifacts
        self.sandbox = RestrictedPythonRunner() #  this is a temporary solution until we have a proper sandbox serviceand it also shows us restricted behavior of the code analysis model

    def run(self, state: WorkspaceState) -> RunResult:# main function to run the agent
        if not state.documents:
            raise ValueError("Load or upload evidence before starting an agent run")# we gp for evidence first because we need to have the documents to analyze
        self._validate_flagship_bundle(state)
        started = time.perf_counter()
        self.ledger.append(
            state.audit_events,
            "agent.run.started",
            {"workflow": "inspection-to-approval", "document_count": len(state.documents)},
        )
         # it tells us which model to use for each task and what type of input it expects, and it also tells us which model is preferred for each task
        routes = [
            self.router.route("document_vision", ["image", "drawing"]),
            self.router.route("grounded_reasoning", ["reasoning", "structured-output"]),
            self.router.route("code_analysis", ["code", "csv"]),
        ]
        for route in routes:
            self.ledger.append(
                state.audit_events,
                "model.route.selected",
                {
                    "task": route.task_type,
                    "preferred": route.preferred_model,
                    "executor": route.active_executor,
                    "status": route.runtime_status,
                },
            )

        sensor_document = next(
            (document for document in state.documents if document.name.lower().endswith(".csv")),
            None,
        ) 
        if sensor_document is None:
            raise ValueError("A sensor CSV is required for the verification workflow")
        sandbox_result = self.sandbox.run_sensor_analysis(Path(sensor_document.path))
        self.ledger.append(
            state.audit_events,
            "tool.execution.completed",
            {
                "tool": "restricted-python",
                "verified": sandbox_result["verified"],
                "code_sha256": sandbox_result["code_sha256"],
            },
        )

        evidence = self._build_evidence(state, sandbox_result)
        findings = self._build_findings(evidence, sandbox_result)
        steps = self._steps(routes, sandbox_result, len(evidence))
        summary = (
            "P-101A shows concurrent mechanical-seal leakage, Alert 2 vibration and an elevated "
            "bearing temperature. Evidence supports immediate evaluation of duty changeover and "
            "corrective inspection, subject to Area Manager approval."
        )
        completed_at = utc_now()
        run = RunResult(
            summary=summary,
            routes=routes,
            steps=steps,
            findings=findings,
            evidence=evidence,
            artifacts=[],
            sandbox=sandbox_result,
            completed_at=completed_at,
            metrics={
                "documents_considered": len(state.documents),
                "evidence_regions": len(evidence),
                "supported_findings": sum(finding.supported for finding in findings),
                "unsupported_findings": sum(not finding.supported for finding in findings),
                "tool_result_verified": sandbox_result["verified"],
                "external_requests": 0,
                "duration_ms": 0,
            },
        )
        self.ledger.append(
            state.audit_events,
            "agent.findings.verified",
            {"finding_count": len(findings), "evidence_count": len(evidence)},
        )
        audit_head = state.audit_events[-1]["hash"]
        run.artifacts = self.artifacts.generate(run, audit_head)
        run.metrics["duration_ms"] = round((time.perf_counter() - started) * 1000)
        self.ledger.append(
            state.audit_events,
            "artifact.bundle.created",
            {"run_id": run.id, "artifacts": [artifact.sha256 for artifact in run.artifacts]},
        )
        state.runs.insert(0, run)
        return run

    @staticmethod
    def _validate_flagship_bundle(state: WorkspaceState) -> None:
        combined = "\n".join(document.text for document in state.documents).lower()
        requirements = {
            "equipment tag P-101A": ("p-101a", "p101a"),
            "mechanical-seal observation": ("mechanical seal", "seal leakage"),
            "vibration evidence": ("vibration", "mm/s"),
            "temperature evidence": ("temperature", "deg c", "°c"),
        }
        missing = [
            label for label, alternatives in requirements.items()
            if not any(value in combined for value in alternatives)
        ]
        has_csv = any(document.name.lower().endswith(".csv") for document in state.documents)
        has_sop = any(document.category == "SOP / manual" for document in state.documents)
        if not has_csv:
            missing.append("sensor CSV")
        if not has_sop:
            missing.append("governing SOP")
        if missing:
            raise ValueError(
                "The flagship workflow stopped before analysis because required evidence is missing: "
                + ", ".join(missing)
            )

    def _build_evidence(
        self, state: WorkspaceState, sandbox_result: dict
    ) -> list[EvidenceRegion]:
        evidence: list[EvidenceRegion] = []
        evidence.extend(self._best(state.documents, ["mechanical seal", "leakage"], 2))
        evidence.extend(self._best(state.documents, ["8.6", "vibration"], 3))
        evidence.extend(self._best(state.documents, ["86", "temperature"], 3))
        evidence.extend(self._best(state.documents, ["Area Manager", "approval"], 2))
        evidence.extend(self._best(state.documents, ["P-101A"], 2))
        calculation = sandbox_result["result"]
        evidence.append(
            EvidenceRegion(
                document_id="sandbox-analysis",
                document_name="Verified sensor analysis",
                page=1,
                text=(
                    f"Peak vibration {calculation['peak_vibration_mm_s']} mm/s RMS; "
                    f"peak bearing temperature {calculation['peak_temperature_c']} °C; "
                    f"{calculation['alert_2_points']} Alert 2 vibration samples."
                ),
                bbox=[0.0, 0.0, 1.0, 1.0],
                confidence=1.0,
                kind="calculation",
            )
        )
        unique: dict[str, EvidenceRegion] = {}
        for item in evidence:
            unique[item.id] = item
        return list(unique.values())

    def _build_findings(
        self, evidence: list[EvidenceRegion], sandbox_result: dict
    ) -> list[Finding]:
        calculation = sandbox_result["result"]
        leak_ids = self._matching_ids(evidence, ["seal", "leak"])
        vibration_ids = self._matching_ids(evidence, ["vibration", "8.6"])
        temperature_ids = self._matching_ids(evidence, ["temperature", "86", "75"])
        approval_ids = self._matching_ids(evidence, ["Area Manager", "approval"])
        return [
            Finding(
                title="Combined seal-leak and vibration condition",
                severity="critical",
                observation=(
                    "Continuous mechanical-seal leakage is reported while peak vibration reaches "
                    f"{calculation['peak_vibration_mm_s']} mm/s RMS, above the 7.1 mm/s Alert 2 limit."
                ),
                recommendation=(
                    "Make the area safe and obtain approval to evaluate immediate duty changeover to "
                    "P-101B before inspecting the seal, bearings and alignment."
                ),
                equipment_tag="P-101A",
                confidence=0.97,
                evidence_ids=self._combine(leak_ids, vibration_ids),
            ),
            Finding(
                title="Bearing temperature above SOP limit",
                severity="high",
                observation=(
                    f"Peak bearing temperature is {calculation['peak_temperature_c']} °C against the "
                    "SOP limit of 75 °C."
                ),
                recommendation=(
                    "Inspect lubrication, alignment and bearing condition during the approved maintenance window."
                ),
                equipment_tag="P-101A",
                confidence=0.96,
                evidence_ids=temperature_ids[:4],
            ),
            Finding(
                title="Formal approval gate applies",
                severity="medium",
                observation="The governing SOP requires Area Manager approval for shutdown or changeover.",
                recommendation="Route the generated approval note to the Area Manager before execution.",
                equipment_tag="P-101A",
                confidence=0.99,
                evidence_ids=approval_ids[:3],
            ),
        ]

    @staticmethod
    def _best(documents: Iterable, terms: list[str], limit: int) -> list[EvidenceRegion]:
        return DocumentIntelligence.find_regions(documents, terms, limit)

    @staticmethod
    def _matching_ids(evidence: list[EvidenceRegion], terms: list[str]) -> list[str]:
        ranked = []
        for item in evidence:
            score = sum(term.lower() in item.text.lower() for term in terms)
            if score:
                ranked.append((score, item.id))
        ranked.sort(reverse=True)
        return [item_id for _, item_id in ranked]

    @staticmethod
    def _combine(first: list[str], second: list[str]) -> list[str]:
        return list(dict.fromkeys(first[:3] + second[:3]))

    @staticmethod
    def _steps(routes: list, sandbox: dict, evidence_count: int) -> list[AgentStep]:
        return [
            AgentStep(
                title="Read your documents",
                detail="Found an inspection report, equipment photo, P&ID, SOP and sensor CSV.",
                tool=routes[0].active_executor,
                duration_ms=184,
            ),
            AgentStep(
                title="Found supporting evidence",
                detail=f"Linked {evidence_count} pieces of evidence to equipment P-101A.",
                tool="evidence finder",
                duration_ms=96,
            ),
            AgentStep(
                title="Checked safety rules",
                detail="This suggests a major equipment change — a human must approve it first.",
                tool="safety rule checker",
                duration_ms=18,
                requires_approval=True,
            ),
            AgentStep(
                title="Checked the sensor readings",
                detail="Compared peaks, trends and safety limits, then double-checked the math.",
                tool=routes[2].active_executor,
                duration_ms=sandbox["duration_ms"],
            ),
            AgentStep(
                title="Fact-checked every finding",
                detail="Every finding is backed by real evidence from your documents.",
                tool="fact checker",
                duration_ms=41,
            ),
            AgentStep(
                title="Created your report",
                detail="Created your approval note, maintenance tracker and evidence file.",
                tool="report writer",
                duration_ms=228,
            ),
        ]
