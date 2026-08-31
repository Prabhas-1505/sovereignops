from __future__ import annotations

import hashlib
import html
import mimetypes
import re
from pathlib import Path
from typing import Iterable, Optional

import fitz
import pytesseract
from PIL import Image
from pytesseract import Output

from app.models import DocumentRecord, EvidenceRegion


TAG_PATTERN = re.compile(r"\b[A-Z]{1,4}[- ]?\d{2,4}[A-Z]?\b")


class DocumentIntelligence:
    def ingest(self, path: Path, display_name: Optional[str] = None) -> DocumentRecord:
        name = display_name or path.name
        media_type = mimetypes.guess_type(name)[0] or "application/octet-stream"
        suffix = path.suffix.lower()
        parser = "plain-text"
        confidence = 1.0

        if suffix == ".pdf":
            text, regions, parser, confidence = self._extract_pdf(path, name)
        elif suffix in {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp"}:
            text, regions, confidence = self._extract_image(path, name)
            parser = "tesseract-local-ocr"
        elif suffix == ".svg":
            raw = path.read_text(encoding="utf-8", errors="ignore")
            text = html.unescape(" ".join(re.findall(r">([^<>]+)<", raw)))
            regions = self._regions_from_text(text, name, "drawing")
            parser = "local-svg-parser"
        else:
            text = path.read_text(encoding="utf-8", errors="ignore")
            kind = "table" if suffix == ".csv" else "text"
            regions = self._regions_from_text(text, name, kind)

        sha256 = hashlib.sha256(path.read_bytes()).hexdigest()
        tags = sorted({self._normalise_tag(tag) for tag in TAG_PATTERN.findall(text)})
        record_id = regions[0].document_id if regions else f"doc-{sha256[:10]}"
        return DocumentRecord(
            id=record_id,
            name=name,
            path=str(path),
            media_type=media_type,
            category=self._classify(name, text),
            size_bytes=path.stat().st_size,
            sha256=sha256,
            text=text,
            regions=regions,
            equipment_tags=tags,
            parser=parser,
            parser_confidence=confidence,
        )

    def _extract_pdf(
        self, path: Path, name: str
    ) -> tuple[str, list[EvidenceRegion], str, float]:
        pdf = fitz.open(path)
        text_parts: list[str] = []
        regions: list[EvidenceRegion] = []
        native_chars = sum(len(page.get_text("text").strip()) for page in pdf)
        if native_chars >= 80:
            for page_number, page in enumerate(pdf, start=1):
                blocks = page.get_text("blocks")
                for block in blocks:
                    block_text = str(block[4]).strip()
                    if not block_text:
                        continue
                    page_rect = page.rect
                    bbox = [
                        block[0] / page_rect.width,
                        block[1] / page_rect.height,
                        (block[2] - block[0]) / page_rect.width,
                        (block[3] - block[1]) / page_rect.height,
                    ]
                    regions.append(
                        EvidenceRegion(
                            document_id="pending",
                            document_name=name,
                            page=page_number,
                            text=block_text,
                            bbox=[round(value, 4) for value in bbox],
                        )
                    )
                    text_parts.append(block_text)
            document_id = f"doc-{hashlib.sha1(path.read_bytes()).hexdigest()[:10]}"
            for region in regions:
                region.document_id = document_id
            text = "\n".join(text_parts)
            return text, regions, "pymupdf-native", 0.99

        confidence_values: list[float] = []
        for page_number, page in enumerate(pdf, start=1):
            pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
            image = Image.frombytes("RGB", [pix.width, pix.height], pix.samples)
            page_text, page_regions, page_conf = self._ocr_image(image, name, page_number)
            text_parts.append(page_text)
            regions.extend(page_regions)
            confidence_values.append(page_conf)
        document_id = f"doc-{hashlib.sha1(path.read_bytes()).hexdigest()[:10]}"
        for region in regions:
            region.document_id = document_id
        average = sum(confidence_values) / len(confidence_values) if confidence_values else 0.0
        return "\n".join(text_parts), regions, "pymupdf-render+tesseract-local", average

    def _extract_image(
        self, path: Path, name: str
    ) -> tuple[str, list[EvidenceRegion], float]:
        with Image.open(path) as source:
            image = source.convert("RGB")
        text, regions, confidence = self._ocr_image(image, name, 1)
        document_id = f"doc-{hashlib.sha1(path.read_bytes()).hexdigest()[:10]}"
        for region in regions:
            region.document_id = document_id
        return text, regions, confidence

    def _ocr_image(
        self, image: Image.Image, name: str, page_number: int
    ) -> tuple[str, list[EvidenceRegion], float]:
        data = pytesseract.image_to_data(image, output_type=Output.DICT, config="--psm 6")
        line_groups: dict[tuple[int, int, int], list[int]] = {}
        confidence_values: list[float] = []
        for index, word in enumerate(data["text"]):
            word = word.strip()
            try:
                confidence = float(data["conf"][index])
            except (TypeError, ValueError):
                confidence = -1
            if not word or confidence < 0:
                continue
            key = (data["block_num"][index], data["par_num"][index], data["line_num"][index])
            line_groups.setdefault(key, []).append(index)
            confidence_values.append(confidence)

        regions: list[EvidenceRegion] = []
        lines: list[str] = []
        for indexes in line_groups.values():
            words = [data["text"][index].strip() for index in indexes]
            line = " ".join(word for word in words if word)
            if not line:
                continue
            left = min(data["left"][index] for index in indexes)
            top = min(data["top"][index] for index in indexes)
            right = max(data["left"][index] + data["width"][index] for index in indexes)
            bottom = max(data["top"][index] + data["height"][index] for index in indexes)
            line_conf = sum(float(data["conf"][index]) for index in indexes) / len(indexes)
            regions.append(
                EvidenceRegion(
                    document_id="pending",
                    document_name=name,
                    page=page_number,
                    text=line,
                    bbox=[
                        round(left / image.width, 4),
                        round(top / image.height, 4),
                        round((right - left) / image.width, 4),
                        round((bottom - top) / image.height, 4),
                    ],
                    confidence=round(max(0.0, line_conf / 100), 3),
                    kind="text",
                )
            )
            lines.append(line)

        average = sum(confidence_values) / len(confidence_values) / 100 if confidence_values else 0.0
        return "\n".join(lines), regions, round(average, 3)

    def _regions_from_text(
        self, text: str, name: str, kind: str
    ) -> list[EvidenceRegion]:
        document_id = f"doc-{hashlib.sha1(text.encode()).hexdigest()[:10]}"
        if kind == "table":
            blocks = [line.strip() for line in text.splitlines() if line.strip()]
        else:
            blocks = [block.strip() for block in re.split(r"\n\s*\n", text) if block.strip()]
        if not blocks:
            blocks = [line.strip() for line in text.splitlines() if line.strip()]
        regions: list[EvidenceRegion] = []
        for index, block in enumerate(blocks):
            y = 0.06 + (index % 12) * 0.07
            regions.append(
                EvidenceRegion(
                    document_id=document_id,
                    document_name=name,
                    text=block,
                    bbox=[0.06, round(y, 3), 0.88, 0.055],
                    kind=kind,
                )
            )
        return regions

    @staticmethod
    def _classify(name: str, text: str) -> str:
        sample = f"{name} {text[:1000]}".lower()
        if "sop" in sample or "procedure" in sample:
            return "SOP / manual"
        if "inspection" in sample or "observed" in sample:
            return "Inspection report"
        if "pid" in sample or "p&id" in sample or name.lower().endswith(".svg"):
            return "Engineering drawing"
        if name.lower().endswith(".csv"):
            return "Sensor data"
        if any(token in sample for token in (".png", ".jpg", "photo")):
            return "Equipment image"
        return "General document"

    @staticmethod
    def _normalise_tag(tag: str) -> str:
        return tag.replace(" ", "-")

    @staticmethod
    def find_regions(
        documents: Iterable[DocumentRecord], terms: Iterable[str], limit: int = 5
    ) -> list[EvidenceRegion]:
        lowered = [term.lower() for term in terms]
        ranked: list[tuple[int, EvidenceRegion]] = []
        for document in documents:
            for region in document.regions:
                score = sum(2 if term in region.text.lower() else 0 for term in lowered)
                if score:
                    ranked.append((score, region))
        ranked.sort(key=lambda item: (item[0], item[1].confidence), reverse=True)
        return [item[1] for item in ranked[:limit]]
