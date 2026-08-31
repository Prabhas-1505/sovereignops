from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import Any


ANALYSIS_CODE = '''
import csv
import json
import statistics
import sys

source = sys.argv[1]
with open(source, newline="", encoding="utf-8") as handle:
    rows = list(csv.DictReader(handle))

vibration = [float(row["vibration_mm_s"]) for row in rows]
temperature = [float(row["bearing_temp_c"]) for row in rows]
result = {
    "sample_count": len(rows),
    "peak_vibration_mm_s": max(vibration),
    "peak_temperature_c": max(temperature),
    "average_vibration_mm_s": round(statistics.mean(vibration), 2),
    "vibration_trend_mm_s": round(vibration[-1] - vibration[0], 2),
    "alert_2_points": sum(value > 7.1 for value in vibration),
    "temperature_exceedances": sum(value > 75 for value in temperature),
    "input_rows": rows,
}
print(json.dumps(result))
'''.strip()


class RestrictedPythonRunner:
    def run_sensor_analysis(self, source_csv: Path) -> dict[str, Any]:
        started = time.perf_counter()
        with tempfile.TemporaryDirectory(prefix="sovereignops-task-") as directory:
            task_dir = Path(directory)
            script = task_dir / "analyze.py"
            local_input = task_dir / "input.csv"
            script.write_text(ANALYSIS_CODE, encoding="utf-8")
            local_input.write_bytes(source_csv.read_bytes())
            command = [sys.executable, "-I", str(script), str(local_input)]
            environment = {
                "PATH": os.environ.get("PATH", "/usr/bin:/bin"),
                "PYTHONHASHSEED": "0",
                "NO_PROXY": "*",
                "HTTP_PROXY": "http://127.0.0.1:9",
                "HTTPS_PROXY": "http://127.0.0.1:9",
            }
            completed = subprocess.run(
                command,
                cwd=task_dir,
                env=environment,
                capture_output=True,
                text=True,
                timeout=8,
                check=True,
            )
            result = json.loads(completed.stdout)
        duration_ms = round((time.perf_counter() - started) * 1000)
        return {
            "executor": "python-isolated-mode",
            "network": "proxy-denied; use container profile for OS-level network isolation",
            "timeout_seconds": 8,
            "working_directory": "ephemeral",
            "code_sha256": __import__("hashlib").sha256(ANALYSIS_CODE.encode()).hexdigest(),
            "duration_ms": duration_ms,
            "verified": self._verify(result),
            "result": result,
        }

    @staticmethod
    def _verify(result: dict[str, Any]) -> bool:
        rows = result.get("input_rows", [])
        if not rows:
            return False
        vibration = [float(row["vibration_mm_s"]) for row in rows]
        temperature = [float(row["bearing_temp_c"]) for row in rows]
        return (
            result.get("peak_vibration_mm_s") == max(vibration)
            and result.get("peak_temperature_c") == max(temperature)
            and result.get("sample_count") == len(rows)
        )

