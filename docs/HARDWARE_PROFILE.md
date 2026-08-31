# Hardware profile

## Current development machine

- Apple M2 MacBook Air
- 8 CPU cores
- 8 GB unified memory
- No discrete NVIDIA GPU

This machine is suitable for the deterministic vertical slice, local OCR, document generation and small quantized model experiments. It is not representative of the mid-range GPU workstation expected for the SIH demonstration.

## Recommended SIH demonstration machine

- Linux workstation
- NVIDIA GPU with 24 GB VRAM where available
- 64 GB system RAM
- At least 150 GB free SSD space for multiple model weights, containers and evaluation data
- All model weights and dependencies preloaded before the event

## Model-selection rule

Do not select models from public leaderboard position alone. For each task profile:

1. confirm license and redistribution terms;
2. record exact model and quantization hashes;
3. measure quality on the frozen local evaluation set;
4. measure peak memory and latency on the actual demonstration machine;
5. test function/schema compliance;
6. keep one smaller validated fallback.

The current router defaults are candidate labels, not an approval decision. Override them using the environment variables documented in the project README after benchmarking.

