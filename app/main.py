from __future__ import annotations

import shutil
import subprocess
import sys
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.models import WorkspaceState
from app.services.agent import InspectionAgent
from app.services.artifacts import ArtifactStudio
from app.services.documents import DocumentIntelligence
from app.services.ledger import SovereigntyLedger
from app.services.router import ModelRouter
from app.services.store import WorkspaceStore


ROOT = Path(__file__).resolve().parents[1]
STATIC_DIR = ROOT / "app" / "static"
SAMPLE_DIR = ROOT / "sample_data"
RUNTIME_DIR = ROOT / "runtime"
UPLOAD_DIR = RUNTIME_DIR / "uploads"
ARTIFACT_DIR = RUNTIME_DIR / "artifacts"
for directory in (UPLOAD_DIR, ARTIFACT_DIR):
    directory.mkdir(parents=True, exist_ok=True)

store = WorkspaceStore(RUNTIME_DIR / "state.json")
documents = DocumentIntelligence()
ledger = SovereigntyLedger()
router = ModelRouter()
agent = InspectionAgent(router, ledger, ArtifactStudio(ARTIFACT_DIR))

app = FastAPI(
    title="SovereignOps AI",
    description="Evidence-first on-premise agentic AI workbench",
    version="0.1.0",
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "healthy", "mode": "local-only", "version": app.version}


@app.get("/api/state")
def workspace_state() -> dict:
    state = store.get()
    return {
        "workspace": state,
        "sovereignty": ledger.status(state.audit_events),
        "models": router.registry(),
    }


@app.get("/api/sovereignty")
def sovereignty_status() -> dict:
    state = store.get()
    return ledger.status(state.audit_events)


@app.post("/api/demo/load")
def load_demo() -> dict:
    _ensure_samples()
    state = WorkspaceState()
    names = [
        "inspection_report_scan.pdf",
        "p101_equipment_photo.png",
        "p101_pid_excerpt.svg",
        "rotating_equipment_sop.md",
        "p101_sensor_readings.csv",
    ]
    for name in names:
        state.documents.append(documents.ingest(SAMPLE_DIR / name))
    ledger.append(
        state.audit_events,
        "workspace.bundle.loaded",
        {
            "source": "bundled-public-demonstration-data",
            "documents": [document.sha256 for document in state.documents],
        },
    )
    store.replace(state)
    return workspace_state()


@app.post("/api/workspace/reset")
def reset_workspace() -> dict:
    for directory in (UPLOAD_DIR, ARTIFACT_DIR):
        for child in directory.iterdir():
            if child.name == ".gitkeep":
                continue
            if child.is_dir():
                shutil.rmtree(child)
            else:
                child.unlink()
    store.reset()
    return workspace_state()


@app.post("/api/documents")
async def upload_documents(files: list[UploadFile] = File(...)) -> dict:
    state = store.get()
    allowed = {".pdf", ".png", ".jpg", ".jpeg", ".tif", ".tiff", ".txt", ".md", ".csv", ".svg"}
    for upload in files:
        safe_name = Path(upload.filename or "upload.bin").name
        suffix = Path(safe_name).suffix.lower()
        if suffix not in allowed:
            raise HTTPException(415, f"Unsupported file type: {suffix or 'unknown'}")
        content = await upload.read()
        if len(content) > 25 * 1024 * 1024:
            raise HTTPException(413, f"{safe_name} exceeds the 25 MB prototype limit")
        destination = UPLOAD_DIR / safe_name
        destination.write_bytes(content)
        record = documents.ingest(destination, safe_name)
        state.documents = [item for item in state.documents if item.name != safe_name]
        state.documents.append(record)
        ledger.append(
            state.audit_events,
            "document.ingested",
            {"name": safe_name, "sha256": record.sha256, "parser": record.parser},
        )
    store.replace(state)
    return workspace_state()


@app.post("/api/runs")
def run_workflow() -> dict:
    state = store.get()
    try:
        result = agent.run(state)
    except ValueError as exc:
        raise HTTPException(400, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(500, f"Workflow failed safely: {exc}") from exc
    store.replace(state)
    return {"run": result, "sovereignty": ledger.status(state.audit_events)}


@app.get("/api/documents/{document_id}/content")
def document_content(document_id: str) -> FileResponse:
    state = store.get()
    record = next((item for item in state.documents if item.id == document_id), None)
    if record is None:
        raise HTTPException(404, "Document not found")
    path = Path(record.path).resolve()
    if not path.is_file() or not (path.is_relative_to(ROOT.resolve()) if hasattr(path, "is_relative_to") else str(path).startswith(str(ROOT.resolve()))):
        raise HTTPException(404, "Document content is unavailable")
    return FileResponse(path, media_type=record.media_type, filename=record.name)


@app.get("/api/artifacts/{run_id}/{filename}")
def artifact_download(run_id: str, filename: str) -> FileResponse:
    safe_run = Path(run_id).name
    safe_name = Path(filename).name
    path = ARTIFACT_DIR / safe_run / safe_name
    if not path.is_file():
        raise HTTPException(404, "Artifact not found")
    return FileResponse(path, filename=safe_name)


def _ensure_samples() -> None:
    required = [SAMPLE_DIR / "inspection_report_scan.pdf", SAMPLE_DIR / "p101_equipment_photo.png"]
    if all(path.exists() for path in required):
        return
    completed = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "generate_samples.py")],
        cwd=ROOT,
        capture_output=True,
        text=True,
        timeout=30,
    )
    if completed.returncode != 0:
        raise RuntimeError(f"Could not generate sample data: {completed.stderr}")


app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")

