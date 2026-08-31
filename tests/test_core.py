from __future__ import annotations

import tempfile
import unittest
import zipfile
from pathlib import Path

from openpyxl import load_workbook

from app.models import WorkspaceState
from app.services.agent import InspectionAgent
from app.services.artifacts import ArtifactStudio
from app.services.documents import DocumentIntelligence
from app.services.ledger import SovereigntyLedger
from app.services.router import ModelRouter


class LedgerTests(unittest.TestCase):
    def test_hash_chain_detects_tampering(self) -> None:
        ledger = SovereigntyLedger()
        events = []
        ledger.append(events, "document.ingested", {"sha256": "abc"})
        ledger.append(events, "tool.completed", {"verified": True})
        self.assertTrue(ledger.verify(events))
        events[0]["details"]["sha256"] = "tampered"
        self.assertFalse(ledger.verify(events))


class DocumentTests(unittest.TestCase):
    def test_text_ingestion_preserves_equipment_tag_and_regions(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "inspection.txt"
            path.write_text("Inspection of P-101A\nVibration measured 8.6 mm/s RMS", encoding="utf-8")
            record = DocumentIntelligence().ingest(path)
            self.assertIn("P-101A", record.equipment_tags)
            self.assertEqual(record.category, "Inspection report")
            self.assertGreaterEqual(len(record.regions), 1)
            self.assertTrue(all(region.document_id == record.id for region in record.regions))


class WorkflowTests(unittest.TestCase):
    def _bundle(self, root: Path) -> WorkspaceState:
        files = {
            "inspection.txt": (
                "P-101A inspection observed continuous mechanical seal leakage. "
                "Vibration was 8.6 mm/s RMS and bearing temperature was 86 deg C."
            ),
            "equipment_sop.md": (
                "# SOP\nVibration above 7.1 mm/s is Alert 2. Temperature shall be below 75 °C. "
                "Mechanical seal leakage requires action. Area Manager approval is required."
            ),
            "sensor.csv": (
                "timestamp,vibration_mm_s,bearing_temp_c\n"
                "2026-08-29T08:00:00,3.8,69\n"
                "2026-08-29T18:00:00,8.6,86\n"
            ),
        }
        intelligence = DocumentIntelligence()
        state = WorkspaceState()
        for name, content in files.items():
            path = root / name
            path.write_text(content, encoding="utf-8")
            state.documents.append(intelligence.ingest(path))
        return state

    def test_complete_workflow_generates_valid_artifacts(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            state = self._bundle(root)
            router = ModelRouter()
            router.base_url = "http://127.0.0.1:9"
            ledger = SovereigntyLedger()
            agent = InspectionAgent(router, ledger, ArtifactStudio(root / "artifacts"))
            result = agent.run(state)

            self.assertEqual(result.status, "completed")
            self.assertEqual(len(result.findings), 3)
            self.assertTrue(all(finding.evidence_ids for finding in result.findings))
            self.assertTrue(result.sandbox["verified"])
            self.assertEqual(len(result.artifacts), 3)
            self.assertTrue(ledger.verify(state.audit_events))

            docx_path = root / "artifacts" / result.id / "P101_approval_note.docx"
            xlsx_path = root / "artifacts" / result.id / "P101_maintenance_tracker.xlsx"
            with zipfile.ZipFile(docx_path) as archive:
                self.assertIsNone(archive.testzip())
            workbook = load_workbook(xlsx_path, read_only=True)
            self.assertEqual(
                workbook.sheetnames,
                ["Action tracker", "Sensor trend", "Evidence lineage"],
            )
            workbook.close()
            editable = load_workbook(xlsx_path, data_only=False)
            self.assertEqual(
                editable["Action tracker"]["A1"].value,
                "P-101A Maintenance Action Tracker",
            )
            self.assertTrue(str(editable["Sensor trend"]["D4"].value).startswith("=IF("))
            self.assertEqual(len(editable["Sensor trend"]._charts), 1)
            self.assertGreaterEqual(len(editable["Action tracker"].data_validations.dataValidation), 1)
            editable.close()

    def test_missing_evidence_fails_closed(self) -> None:
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            path = root / "unrelated.txt"
            path.write_text("Unrelated document", encoding="utf-8")
            state = WorkspaceState(documents=[DocumentIntelligence().ingest(path)])
            agent = InspectionAgent(ModelRouter(), SovereigntyLedger(), ArtifactStudio(root / "artifacts"))
            with self.assertRaisesRegex(ValueError, "required evidence is missing"):
                agent.run(state)


if __name__ == "__main__":
    unittest.main()
