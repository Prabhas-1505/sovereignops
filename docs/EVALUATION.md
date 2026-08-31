# Evaluation plan

Claims must be measured on a frozen, manually labelled local test set. Report both successful and failed cases.

| Dimension | Metric | Prototype gate |
|---|---|---|
| OCR | Key-field extraction F1 | ≥ 0.90 |
| Retrieval | Recall@5 for labelled evidence | ≥ 0.90 |
| Grounding | Citation precision | ≥ 0.95 |
| Abstention | Unsupported-question rejection | ≥ 0.90 |
| Routing | Correct profile selection | ≥ 0.90 |
| Artifacts | Files opening without repair warnings | 100% |
| Calculation | Recomputed result agreement | 100% |
| Sandbox | All executions use the approved isolated runner | 100% |
| Sovereignty | External packets during accepted demo run | 0 |
| Audit | Runs with complete valid hash chains | 100% |

## Minimum evaluation set

- 20 scanned inspection pages with varying quality
- 10 SOP/manual sections
- 5 P&ID or drawing excerpts
- 10 sensor tables or CSV files
- 60 labelled questions, including 15 intentionally unsupported questions
- 30 routing prompts across document, reasoning and code tasks

## Required reports

1. Hardware and exact model-weight hashes
2. Per-document OCR and extraction results
3. Retrieval and citation metrics
4. Unsupported-answer failure cases
5. Route confusion matrix
6. End-to-end latency percentiles
7. Artifact validation results
8. Packet capture or firewall-counter evidence

Never present the target column as an achieved result. Store achieved metrics with the commit and dataset version that produced them.

