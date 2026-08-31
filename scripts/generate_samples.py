from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "sample_data"


def font(size: int, bold: bool = False) -> ImageFont.ImageFont:
    candidates = [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for candidate in candidates:
        try:
            return ImageFont.truetype(candidate, size=size, index=1 if bold and candidate.endswith(".ttc") else 0)
        except OSError:
            continue
    return ImageFont.load_default()


def wrapped(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, width: int, size: int) -> int:
    words = text.split()
    lines: list[str] = []
    current = ""
    active_font = font(size)
    for word in words:
        proposal = f"{current} {word}".strip()
        if draw.textlength(proposal, font=active_font) <= width:
            current = proposal
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    x, y = xy
    for line in lines:
        draw.text((x, y), line, font=active_font, fill="#29313a")
        y += int(size * 1.45)
    return y


def inspection_report() -> None:
    canvas = Image.new("RGB", (1400, 1900), "#f4f1e8")
    draw = ImageDraw.Draw(canvas)
    draw.rectangle((70, 65, 1330, 1830), outline="#4b5563", width=3)
    draw.text((110, 105), "UNIT 12 — ROTATING EQUIPMENT INSPECTION", font=font(44, True), fill="#111827")
    draw.text((110, 175), "Report ID: INS-2026-0817     Classification: INTERNAL", font=font(25), fill="#374151")
    draw.line((110, 225, 1290, 225), fill="#6b7280", width=2)

    fields = [
        ("Equipment tag", "P-101A"),
        ("Service", "Crude charge pump"),
        ("Inspection time", "29-Aug-2026 18:10 IST"),
        ("Inspector", "A. Rao / Mechanical Maintenance"),
    ]
    y = 270
    for label, value in fields:
        draw.text((115, y), f"{label}:", font=font(27, True), fill="#111827")
        draw.text((405, y), value, font=font(27), fill="#29313a")
        y += 55

    draw.text((110, 520), "OBSERVATIONS", font=font(32, True), fill="#111827")
    y = wrapped(
        draw,
        (120, 575),
        "1. Continuous hydrocarbon seepage observed at the outboard mechanical seal. Area was barricaded and operations informed.",
        1150,
        27,
    )
    y = wrapped(
        draw,
        (120, y + 25),
        "2. Overall vibration measured 8.6 mm/s RMS at the outboard bearing. Previous reading at 16:00 was 7.6 mm/s RMS.",
        1150,
        27,
    )
    y = wrapped(
        draw,
        (120, y + 25),
        "3. Bearing housing temperature measured 86 deg C. Lubrication level appears normal; alignment requires verification.",
        1150,
        27,
    )

    draw.text((110, y + 55), "PRELIMINARY RECOMMENDATION", font=font(32, True), fill="#111827")
    wrapped(
        draw,
        (120, y + 110),
        "Evaluate immediate duty changeover to standby pump P-101B and inspect the mechanical seal, bearings and alignment. Area Manager approval required before shutdown.",
        1150,
        27,
    )

    draw.rectangle((110, 1520, 1290, 1720), outline="#6b7280", width=2)
    draw.text((135, 1550), "HANDWRITTEN FIELD NOTE", font=font(25, True), fill="#374151")
    draw.text((150, 1610), "Leak increased after 17:30 — standby available.", font=font(34), fill="#1f4d7a")
    draw.text((980, 1760), "Signed: A. Rao", font=font(26), fill="#29313a")

    canvas = canvas.filter(ImageFilter.GaussianBlur(radius=0.25))
    canvas = ImageEnhance.Contrast(canvas).enhance(0.96)
    canvas.save(OUT / "inspection_report_scan.png", optimize=True)
    canvas.save(OUT / "inspection_report_scan.pdf", "PDF", resolution=150.0)


def equipment_photo() -> None:
    image = Image.new("RGB", (1200, 780), "#1b252c")
    draw = ImageDraw.Draw(image)
    draw.rectangle((0, 560, 1200, 780), fill="#38464f")
    draw.ellipse((250, 230, 700, 660), fill="#526571", outline="#9aaab4", width=8)
    draw.rectangle((610, 315, 980, 570), fill="#4b5f6b", outline="#aab6bd", width=8)
    draw.ellipse((910, 335, 1030, 545), fill="#27343c", outline="#aab6bd", width=7)
    draw.rectangle((170, 625, 1030, 690), fill="#242f35", outline="#778892", width=5)
    draw.rectangle((390, 400, 560, 485), fill="#d5d8d2", outline="#111827", width=4)
    draw.text((425, 417), "P-101A", font=font(34, True), fill="#17212b")
    draw.line((885, 530, 900, 610), fill="#ef6a5b", width=10)
    draw.ellipse((875, 600, 915, 640), fill="#f47c67")
    draw.text((65, 65), "FIELD IMAGE · DEMONSTRATION DATA", font=font(29, True), fill="#e5edf1")
    image.save(OUT / "p101_equipment_photo.png", optimize=True)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    inspection_report()
    equipment_photo()
    print(f"Generated sample bundle in {OUT}")

