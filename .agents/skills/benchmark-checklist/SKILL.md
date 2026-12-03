---
name: benchmark-checklist
description: Design and run a reproducible before/after benchmark for a DeesseJS performance change. Use only when performance is the requested outcome or changed contract.
---

# Benchmark a performance change

Define the user-relevant operation, correctness conditions, environment, dataset, and baseline before timing. Compare the same commit/configuration dimensions, warm-up, concurrency, and resource limits. Alternate baseline and candidate runs where practical; collect at least five valid repetitions per side and report median and range. Record exact commands and raw results. Count errors and verify output equivalence so faster failure is not called improvement. Explain noise, bottlenecks, and user impact. If no comparable baseline or safe environment exists, report inconclusive. Do not use this for ordinary correctness verification.
