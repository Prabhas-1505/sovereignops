from __future__ import annotations

import json
from pathlib import Path
from threading import RLock

from app.models import WorkspaceState, utc_now


class WorkspaceStore:
    def __init__(self, state_path: Path) -> None:
        self.state_path = state_path
        self._lock = RLock()
        self._state = self._load()

    def _load(self) -> WorkspaceState:
        if self.state_path.exists():
            try:
                return WorkspaceState.model_validate_json(self.state_path.read_text())
            except Exception:
                pass
        return WorkspaceState()

    def get(self) -> WorkspaceState:
        with self._lock:
            return self._state.model_copy(deep=True)

    def replace(self, state: WorkspaceState) -> WorkspaceState:
        with self._lock:
            state.updated_at = utc_now()
            self._state = state
            self._persist()
            return self.get()

    def reset(self) -> WorkspaceState:
        return self.replace(WorkspaceState())

    def _persist(self) -> None:
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        payload = self._state.model_dump(mode="json")
        self.state_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

