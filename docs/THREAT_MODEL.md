# Prototype threat model

## Protected assets

- Confidential source documents and extracted text
- Model weights and approved model configuration
- Generated approval notes, spreadsheets and code results
- User identity, authorization policy and approval decisions
- Audit-chain integrity

## Primary threats and controls

| Threat | Prototype control | Production requirement |
|---|---|---|
| Data exfiltration by model or tool | No cloud client; local inference URL; proxy-denied subprocess | Default-deny host firewall and networkless tool containers |
| Prompt injection inside a document | Source content is treated as evidence, not authority | Content-policy classifier and tool-call taint tracking |
| Unsupported recommendation | Finding-to-region links and preflight evidence checks | Independent claim-entailment evaluation and calibrated abstention |
| Arbitrary code execution | Fixed audited analysis, isolated Python mode, timeout and ephemeral directory | Non-root container, seccomp/AppArmor, CPU/memory/file limits |
| Cross-user document leakage | Single demonstration workspace | RBAC, document ACL filters and separate encryption keys |
| Audit alteration | SHA-256 hash chain | Signed append-only remote/local security log with protected clock |
| Malicious model weights | Configured model registry | Offline package signing, SBOM, license review and weight hashes |
| Misleading sovereignty claim | UI separates monitoring from enforcement | Independent packet sensor and documented air-gap acceptance test |

## Trust boundaries

1. Browser to local API
2. API to model runtime
3. Orchestrator to tool sandbox
4. Document parser to evidence store
5. Artifact generator to reviewed output
6. Application ledger to infrastructure telemetry

Every boundary must have explicit input validation, an allowlist and a recorded audit event before production deployment.

