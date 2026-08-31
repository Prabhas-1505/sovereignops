# Architecture and engineering decisions

## Product boundary

SovereignOps treats the AI model as one replaceable component inside a controlled evidence-and-action system. Models never receive direct shell, unrestricted file or network access. The orchestrator owns state transitions; policy code owns authorization; tools return typed results; the verifier decides whether a claim may appear in an artifact.

```text
Browser
  │
  ▼
FastAPI gateway ─────── Audit hash chain
  │
  ▼
Bounded orchestrator
  ├── Evidence preflight
  ├── Capability router ── Local inference adapter
  ├── Document intelligence
  ├── Evidence retriever
  ├── Approval policy
  ├── Restricted tool runner
  ├── Claim verifier
  └── Artifact studio
```

## Agent state machine

The workflow is intentionally finite:

1. `INGESTED` — files are hashed, classified and parsed locally.
2. `PREFLIGHTED` — required evidence types and asset identifiers are present.
3. `ROUTED` — each task has one explainable model/executor decision.
4. `GROUNDED` — candidate evidence regions are attached to the asset.
5. `POLICY_CHECKED` — consequential actions receive an approval requirement.
6. `TOOLS_EXECUTED` — bounded tools return typed results and hashes.
7. `VERIFIED` — every finding has supporting evidence and calculation checks.
8. `DELIVERED` — editable files and a manifest are written.
9. `SEALED` — artifact hashes become an audit event.

Any missing prerequisite moves directly to a safe failure. There is no autonomous retry loop.

## Core data objects

- `DocumentRecord`: file identity, hash, parser, classification and extracted tags
- `EvidenceRegion`: document, page, normalized bounding box, text and confidence
- `RouteDecision`: task profile, preferred model, active executor and explanation
- `Finding`: severity, observation, recommendation, confidence and evidence IDs
- `AgentStep`: visible bounded state transition and tool identity
- `ArtifactRecord`: generated file, type, size, hash and local URL
- `AuditEvent`: sequence, timestamp, previous hash and current hash

## Model integration contract

A production model adapter must expose:

```text
list_models() -> installed model manifests
classify(task, schema) -> typed task classification
vision(image, prompt, schema) -> regions and structured observations
reason(evidence_bundle, policy, schema) -> candidate findings
code_plan(task, schema) -> proposed bounded calculation plan
```

All outputs are schema-validated. Evidence and deterministic checks remain authoritative; a model response alone cannot authorize a finding or action.

## Retrieval migration

The prototype uses in-memory region ranking. Replace it behind the same evidence interface with:

1. structure-aware chunking;
2. dense and lexical retrieval;
3. equipment-tag, revision and ACL filters;
4. local reranking;
5. exact region preservation;
6. claim-to-evidence evaluation.

## Deployment profiles

### Demonstration

- Single workstation
- Preloaded local models
- Local API and browser
- Application audit plus host packet counter
- Network-disabled tool container

### Enterprise pilot

- Separate model, API, vector and sandbox services
- Internal identity provider and document ACLs
- Signed model packages and SBOM
- Default-deny egress at host/network layer
- Central append-only audit target
- Backup, retention and disaster-recovery policy

