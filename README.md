# SovereignOps AI

SovereignOps is an evidence-first, on-premise agentic AI workbench prototype for SIH26117. It demonstrates how confidential industrial evidence can become verified, editable decision deliverables without relying on a cloud service.

The flagship workflow connects a scanned inspection report, equipment image, P&ID excerpt, governing SOP and sensor CSV for pump P-101A. It performs local OCR, builds source-region evidence, runs a restricted calculation, applies an approval policy and generates a Word approval note, Excel maintenance tracker and JSON evidence manifest.

## What works now

- Local OCR for scanned PDFs and images using Tesseract and PyMuPDF
- Equipment-tag extraction and page/region evidence coordinates
- Automatic task routing across vision, reasoning and coding profiles
- Transparent deterministic fallbacks when preferred Ollama models are absent
- Bounded inspection-to-approval workflow with a fail-closed evidence check
- Restricted, ephemeral Python calculation runner with result verification
- Editable DOCX and XLSX generation with evidence lineage
- Hash-chained audit events with tamper verification
- Sovereignty console that distinguishes app observations from infrastructure enforcement
- Responsive, dependency-free web interface served by FastAPI
- Fully generated, non-proprietary refinery demonstration bundle

## Honest prototype boundary

This repository does not claim production readiness.

| Capability | Current state | Next production step |
|---|---|---|
| Model routing | Profiles, scoring and local Ollama discovery work; deterministic executors are used when models are absent | Benchmark, install and integrate approved local model outputs into the verifier |
| Retrieval | Region-aware local ranking for the flagship bundle | Add Qdrant hybrid retrieval and reranking |
| Code isolation | Python isolated mode, ephemeral directory, timeout and denied proxy | Run tools in a non-root container with `network=none`, seccomp and resource limits |
| Network proof | Application requests, process connections and audit scope are reported separately | Add host firewall counters or eBPF capture to the production deployment |
| Access control | Demonstration role is visible in the UI | Add identity provider integration, RBAC and document-level ACL filtering |
| P&ID understanding | Local text/tag extraction and visual-source retention | Add symbol detection and topology validation using an engineering-labelled test set |

The interface intentionally shows **Fallback** and **Monitor mode** when those stronger controls are not active.

## Run locally

Python 3.9+ and Tesseract are required.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
./run.sh
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000), select **Load secured demo bundle**, then **Run inspection agent**.

The current machine already has the required Python libraries and Tesseract, so `./run.sh` is sufficient here.

## Add local models

The router checks an Ollama runtime at `http://127.0.0.1:11434` by default. Model names can be configured without changing application code:

```bash
export SOVEREIGNOPS_VISION_MODEL="your-approved-vision-model"
export SOVEREIGNOPS_REASONING_MODEL="your-approved-reasoning-model"
export SOVEREIGNOPS_CODE_MODEL="your-approved-code-model"
export OLLAMA_BASE_URL="http://127.0.0.1:11434"
./run.sh
```

An installed model is only a deployment input. Before the UI should present it as approved, evaluate it against the project benchmark set, review its license and record the exact weight hash.

## Test

```bash
python3 -m unittest discover -s tests -v
```

Tests cover document lineage, ledger tamper detection, fail-closed analysis, verified code execution and structural validation of generated DOCX/XLSX files.

## Repository map

```text
app/main.py                 FastAPI endpoints and local file serving
app/models.py               Evidence, route, finding and audit schemas
app/services/documents.py   PDF/image OCR and region extraction
app/services/router.py      Explainable local model selection
app/services/agent.py       Bounded flagship workflow
app/services/sandbox.py     Restricted calculation execution
app/services/artifacts.py   Word, Excel and manifest generation
app/services/ledger.py      Sovereignty status and hash chain
app/static/                 Judge-facing workbench UI
sample_data/                Generated public demonstration bundle
docs/                       Architecture, security and demo guidance
tests/                      Automated core verification
```

## Security note

Do not use `development` or `monitor` mode as proof of an air gap. The SIH demonstration should run with preloaded dependencies and models, default-deny host egress, network-disabled tool containers and an independent packet counter. The application audit ledger complements those controls; it does not replace them.

