from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime
from pathlib import Path
from typing import Any

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor
from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.chart.series import SeriesLabel
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.utils import get_column_letter

from app.models import ArtifactRecord, RunResult


class ArtifactStudio:
    def __init__(self, artifact_root: Path) -> None:
        self.artifact_root = artifact_root

    def generate(self, run: RunResult, audit_head: str) -> list[ArtifactRecord]:
        run_dir = self.artifact_root / run.id
        run_dir.mkdir(parents=True, exist_ok=True)
        docx_path = run_dir / "P101_approval_note.docx"
        xlsx_path = run_dir / "P101_maintenance_tracker.xlsx"
        manifest_path = run_dir / "evidence_manifest.json"
        self._approval_note(docx_path, run, audit_head)
        self._maintenance_tracker(xlsx_path, run)
        self._manifest(manifest_path, run, audit_head)
        return [
            self._record(run.id, docx_path, "Word approval note", "Editable evidence-backed approval note"),
            self._record(run.id, xlsx_path, "Excel tracker", "Actions, sensor trend and provenance"),
            self._record(run.id, manifest_path, "Audit manifest", "Machine-readable lineage for every finding"),
        ]

    def _approval_note(self, path: Path, run: RunResult, audit_head: str) -> None:
        document = Document()
        section = document.sections[0]
        section.page_width = Inches(8.5)
        section.page_height = Inches(11)
        section.top_margin = Inches(1)
        section.bottom_margin = Inches(1)
        section.left_margin = Inches(1)
        section.right_margin = Inches(1)
        section.header_distance = Inches(0.492)
        section.footer_distance = Inches(0.492)
        styles = document.styles
        styles["Normal"].font.name = "Calibri"
        styles["Normal"].font.size = Pt(11)
        styles["Normal"].paragraph_format.space_after = Pt(6)
        styles["Normal"].paragraph_format.line_spacing = 1.1
        for name, size, before, after in (
            ("Heading 1", 16, 16, 8),
            ("Heading 2", 13, 12, 6),
            ("Heading 3", 12, 8, 4),
        ):
            style = styles[name]
            style.font.name = "Calibri"
            style.font.size = Pt(size)
            style.font.color.rgb = RGBColor(46, 116, 181)
            style.paragraph_format.space_before = Pt(before)
            style.paragraph_format.space_after = Pt(after)
            style.paragraph_format.keep_with_next = True

        header = section.header.paragraphs[0]
        header.text = "SOVEREIGNOPS · MAINTENANCE DECISION DRAFT"
        header.runs[0].font.name = "Calibri"
        header.runs[0].font.size = Pt(8)
        header.runs[0].font.color.rgb = RGBColor(100, 116, 125)
        footer = section.footer.paragraphs[0]
        footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        footer.text = f"{run.id} · INTERNAL"
        footer.runs[0].font.name = "Calibri"
        footer.runs[0].font.size = Pt(8)
        footer.runs[0].font.color.rgb = RGBColor(100, 116, 125)

        title = document.add_paragraph()
        title.paragraph_format.space_after = Pt(4)
        run_text = title.add_run("MAINTENANCE APPROVAL NOTE")
        run_text.bold = True
        run_text.font.name = "Calibri"
        run_text.font.size = Pt(23)
        run_text.font.color.rgb = RGBColor(11, 37, 69)
        subtitle = document.add_paragraph("Equipment P-101A · Unit 12 · INTERNAL")
        subtitle.paragraph_format.space_after = Pt(14)
        subtitle.runs[0].font.size = Pt(11)
        subtitle.runs[0].font.color.rgb = RGBColor(85, 98, 107)

        table = document.add_table(rows=4, cols=2)
        table.style = "Table Grid"
        table.autofit = False
        self._set_table_widths(table, [1.4, 5.1])
        self._shade_row(table.rows[0], "F2F4F7")
        metadata = [
            ("Subject", "Duty/standby changeover and corrective maintenance for P-101A"),
            ("Origin", "SovereignOps inspection-to-approval workflow"),
            ("Approval authority", "Area Manager"),
            ("Audit reference", f"{run.id} / {audit_head[:16]}"),
        ]
        for row, values in zip(table.rows, metadata):
            row.cells[0].text, row.cells[1].text = values
            row.cells[0].paragraphs[0].runs[0].bold = True
            for cell in row.cells:
                cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

        document.add_heading("Decision requested", level=1)
        document.add_paragraph(
            "Approve immediate evaluation of duty changeover to standby pump P-101B and corrective "
            "inspection of the P-101A mechanical seal, bearings, lubrication and alignment."
        )
        document.add_heading("Verified findings", level=1)
        findings_table = document.add_table(rows=1, cols=4)
        findings_table.style = "Table Grid"
        findings_table.autofit = False
        self._set_table_widths(findings_table, [0.75, 1.55, 2.75, 1.45])
        self._shade_row(findings_table.rows[0], "E8EEF5")
        for index, heading in enumerate(("Severity", "Finding", "Measured evidence", "Source IDs")):
            cell = findings_table.rows[0].cells[index]
            cell.text = heading
            cell.paragraphs[0].runs[0].bold = True
        for finding in run.findings:
            cells = findings_table.add_row().cells
            cells[0].text = finding.severity.upper()
            cells[1].text = finding.title
            cells[2].text = finding.observation
            cells[3].text = ", ".join(finding.evidence_ids)

        document.add_page_break()
        document.add_heading("Recommended actions", level=1)
        for finding in run.findings:
            document.add_paragraph(finding.recommendation, style="List Bullet")

        document.add_heading("Evidence register", level=1)
        cited_ids = list(dict.fromkeys(
            evidence_id
            for finding in run.findings
            for evidence_id in finding.evidence_ids
        ))
        cited = [item for item in run.evidence if item.id in cited_ids]
        for evidence in cited:
            excerpt = self._clean_excerpt(evidence.text)
            document.add_paragraph(
                f"[{evidence.id}] {evidence.document_name}, page {evidence.page}: {excerpt}",
                style="List Bullet",
            )

        document.add_paragraph()
        warning = document.add_paragraph(
            "Human review required. This draft was produced locally from the listed evidence and does "
            "not replace the approving authority's engineering judgement."
        )
        warning.runs[0].italic = True
        warning.runs[0].font.color.rgb = RGBColor(153, 74, 29)
        document.save(path)

    def _maintenance_tracker(self, path: Path, run: RunResult) -> None:
        workbook = Workbook()
        actions = workbook.active
        actions.title = "Action tracker"
        actions.sheet_view.showGridLines = False
        actions.merge_cells("A1:H1")
        actions["A1"] = "P-101A Maintenance Action Tracker"
        actions["A1"].font = Font(name="Aptos Display", size=18, bold=True, color="FFFFFF")
        actions["A1"].fill = PatternFill("solid", fgColor="0B2545")
        actions["A1"].alignment = Alignment(vertical="center")
        actions.row_dimensions[1].height = 34
        actions.merge_cells("A2:H2")
        actions["A2"] = "Generated locally · Evidence-backed · Area Manager approval required"
        actions["A2"].font = Font(name="Aptos", size=10, italic=True, color="556B78")
        headers = ["ID", "Equipment", "Severity", "Action", "Owner", "Due", "Status", "Evidence"]
        actions.append([])
        actions.append(headers)
        for index, finding in enumerate(run.findings, start=1):
            actions.append(
                [
                    f"ACT-{index:02d}",
                    finding.equipment_tag,
                    finding.severity.upper(),
                    finding.recommendation,
                    "Mechanical Maintenance",
                    "Immediate" if finding.severity in {"critical", "high"} else "24 hours",
                    "Awaiting approval",
                    ", ".join(finding.evidence_ids),
                ]
            )
        actions.freeze_panes = "A5"
        actions.row_dimensions[4].height = 24
        for row_number in range(5, actions.max_row + 1):
            actions.row_dimensions[row_number].height = 48
        actions.auto_filter.ref = f"A4:H{actions.max_row}"
        status_validation = DataValidation(
            type="list",
            formula1='"Awaiting approval,Approved,In progress,Completed,Deferred"',
            allow_blank=False,
        )
        actions.add_data_validation(status_validation)
        status_validation.add(f"G5:G{max(50, actions.max_row)}")
        red_fill = PatternFill("solid", fgColor="FDE8E7")
        orange_fill = PatternFill("solid", fgColor="FFF1E2")
        actions.conditional_formatting.add(
            f"C5:C{actions.max_row}", FormulaRule(formula=['C5="CRITICAL"'], fill=red_fill)
        )
        actions.conditional_formatting.add(
            f"C5:C{actions.max_row}", FormulaRule(formula=['C5="HIGH"'], fill=orange_fill)
        )

        sensor = workbook.create_sheet("Sensor trend")
        sensor.sheet_view.showGridLines = False
        sensor.merge_cells("A1:D1")
        sensor["A1"] = "P-101A Condition Trend"
        sensor["A1"].font = Font(name="Aptos Display", size=18, bold=True, color="FFFFFF")
        sensor["A1"].fill = PatternFill("solid", fgColor="0B2545")
        sensor.row_dimensions[1].height = 34
        sensor.append([])
        sensor.append(["Timestamp", "Vibration mm/s RMS", "Bearing temp °C", "Condition"])
        rows = run.sandbox.get("result", {}).get("input_rows", [])
        for index, row in enumerate(rows, start=4):
            timestamp = datetime.fromisoformat(row["timestamp"])
            sensor.append(
                [
                    timestamp,
                    float(row["vibration_mm_s"]),
                    float(row["bearing_temp_c"]),
                    f'=IF(OR(B{index}>$G$3,C{index}>$G$4),"EXCEEDS","NORMAL")',
                    timestamp.strftime("%H:%M"),
                ]
            )
        sensor["F2"], sensor["G2"] = "Control limit", "Value"
        sensor["F3"], sensor["G3"] = "Vibration Alert 2", 7.1
        sensor["F4"], sensor["G4"] = "Temperature limit", 75
        sensor["F5"], sensor["G5"] = "Peak vibration", f"=MAX(B4:B{len(rows) + 3})"
        sensor["F6"], sensor["G6"] = "Peak temperature", f"=MAX(C4:C{len(rows) + 3})"
        sensor["A4"].number_format = "yyyy-mm-dd hh:mm"
        for cell in sensor[f"A4:A{len(rows) + 3}"]:
            cell[0].number_format = "yyyy-mm-dd hh:mm"
        sensor.conditional_formatting.add(
            f"D4:D{len(rows) + 3}", FormulaRule(formula=['D4="EXCEEDS"'], fill=red_fill)
        )
        sensor.freeze_panes = "A4"
        sensor.column_dimensions["E"].hidden = True
        sensor.row_dimensions[3].height = 24
        for row_number in range(4, len(rows) + 4):
            sensor.row_dimensions[row_number].height = 24
        if rows:
            chart = LineChart()
            chart.title = "Vibration crossed the 7.1 mm/s Alert 2 limit"
            chart.y_axis.title = "Vibration (mm/s RMS)"
            chart.x_axis.title = "Inspection time"
            chart.y_axis.scaling.min = 0
            chart.y_axis.scaling.max = 10
            data = Reference(sensor, min_col=2, max_col=2, min_row=3, max_row=len(rows) + 3)
            categories = Reference(sensor, min_col=5, min_row=4, max_row=len(rows) + 3)
            chart.add_data(data, titles_from_data=True)
            chart.set_categories(categories)
            if chart.series:
                chart.series[0].tx = SeriesLabel(v="Vibration mm/s RMS")
                chart.series[0].graphicalProperties.solidFill = "2E74B5"
                chart.series[0].graphicalProperties.line.solidFill = "2E74B5"
            chart.height = 7.2
            chart.width = 13.5
            chart.legend = None
            sensor.add_chart(chart, "F8")

        provenance = workbook.create_sheet("Evidence lineage")
        provenance.sheet_view.showGridLines = False
        provenance.merge_cells("A1:E1")
        provenance["A1"] = "Finding-to-Source Evidence Lineage"
        provenance["A1"].font = Font(name="Aptos Display", size=18, bold=True, color="FFFFFF")
        provenance["A1"].fill = PatternFill("solid", fgColor="0B2545")
        provenance.row_dimensions[1].height = 34
        provenance.append([])
        provenance.append(["Evidence ID", "Document", "Page", "Confidence", "Excerpt"])
        for evidence in run.evidence:
            provenance.append(
                [evidence.id, evidence.document_name, evidence.page, evidence.confidence, self._clean_excerpt(evidence.text, 300)]
            )
        provenance.freeze_panes = "A4"
        provenance.row_dimensions[3].height = 24
        for row_number in range(4, provenance.max_row + 1):
            excerpt_length = len(str(provenance.cell(row_number, 5).value or ""))
            provenance.row_dimensions[row_number].height = 34 if excerpt_length < 110 else 52
            provenance.cell(row_number, 4).number_format = "0%"

        for sheet in workbook.worksheets:
            header_row = 4 if sheet.title == "Action tracker" else 3
            for cell in sheet[header_row]:
                cell.font = Font(bold=True, color="FFFFFF")
                cell.fill = PatternFill("solid", fgColor="163548")
                cell.alignment = Alignment(vertical="center")
            for column in range(1, sheet.max_column + 1):
                width = min(52, max(12, max(len(str(sheet.cell(row, column).value or "")) for row in range(1, sheet.max_row + 1)) + 2))
                sheet.column_dimensions[get_column_letter(column)].width = width
            for row in sheet.iter_rows(min_row=header_row + 1):
                for cell in row:
                    cell.alignment = Alignment(vertical="top", wrap_text=True)
        actions.column_dimensions["D"].width = 54
        actions.column_dimensions["H"].width = 34
        sensor.column_dimensions["A"].width = 21
        sensor.column_dimensions["D"].width = 14
        provenance.column_dimensions["B"].width = 30
        provenance.column_dimensions["E"].width = 72
        workbook.save(path)

    @staticmethod
    def _clean_excerpt(text: str, limit: int = 190) -> str:
        cleaned = re.sub(r"[`*_#]+", "", text)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        if len(cleaned) > limit:
            return cleaned[: limit - 1].rstrip() + "…"
        return cleaned

    @staticmethod
    def _shade_row(row, fill: str) -> None:
        for cell in row.cells:
            properties = cell._tc.get_or_add_tcPr()
            shading = properties.find(qn("w:shd"))
            if shading is None:
                shading = OxmlElement("w:shd")
                properties.append(shading)
            shading.set(qn("w:fill"), fill)

    @staticmethod
    def _set_table_widths(table, widths: list[float]) -> None:
        for row in table.rows:
            for cell, width in zip(row.cells, widths):
                cell.width = Inches(width)

    @staticmethod
    def _manifest(path: Path, run: RunResult, audit_head: str) -> None:
        payload: dict[str, Any] = {
            "run_id": run.id,
            "ledger_head": audit_head,
            "summary": run.summary,
            "routes": [route.model_dump() for route in run.routes],
            "findings": [finding.model_dump() for finding in run.findings],
            "evidence": [evidence.model_dump() for evidence in run.evidence],
            "sandbox": run.sandbox,
        }
        path.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    @staticmethod
    def _record(run_id: str, path: Path, kind: str, description: str) -> ArtifactRecord:
        content = path.read_bytes()
        return ArtifactRecord(
            name=path.name,
            kind=kind,
            description=description,
            size_bytes=len(content),
            sha256=hashlib.sha256(content).hexdigest(),
            download_url=f"/api/artifacts/{run_id}/{path.name}",
        )
