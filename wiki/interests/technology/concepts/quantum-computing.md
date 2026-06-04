---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [intellectual, technology, concept]
---

# Quantum Computing

**Field:** Physics, Computer Science, Mathematics, Cryptography

## What it is

Quantum computers are fundamentally different from classical computers. While classical computers use bits (0 or 1), quantum computers use qubits that exploit quantum mechanical properties like superposition and entanglement. A qubit can exist as 0, 1, or both simultaneously until measured. This allows quantum computers to explore multiple solution paths in parallel, making them exponentially more powerful for specific problems (like factoring large numbers or simulating molecules) but not for general-purpose computing.

## The core idea (ELI5)

Imagine you're trying to find your way out of a maze. A classical computer is like exploring one path at a time sequentially. A quantum computer is like exploring all possible paths simultaneously through quantum superposition, then "collapsing" to the correct exit when you measure the result. This parallelism gives quantum computers exponential speedup for certain problems.

## Key quantum principles

- **Superposition**: A qubit can be 0, 1, or both with specific probability amplitudes (unlike bits which are always 0 or 1)
- **Entanglement**: Qubits become correlated so the state of one depends on others, enabling complex relationships
- **Interference**: Quantum algorithms amplify probability of correct answers while suppressing wrong ones
- **Measurement**: Observing a qubit collapses superposition to a definite state (0 or 1)

## Quantum vs Classical

| Aspect | Classical | Quantum |
|--------|-----------|---------|
| **Information unit** | Bit (0 or 1) | Qubit (0, 1, or both) |
| **Power growth** | Linear with transistors | Exponential with qubits |
| **Possible states** | 2^N (one at a time) | 2^N (all simultaneously) |
| **Error rate** | ~1 error per 10^15 operations | ~1 error per 100-1000 operations |
| **Temperature** | Room temperature | Near absolute zero |
| **Use case** | All general computing | Narrow domains (simulation, optimization, cryptography) |

## What Quantum Excels At

- **Factoring large numbers**: Breaking current encryption (threatens RSA, ECDSA)
- **Simulating quantum systems**: Molecules, materials, chemical reactions
- **Optimization problems**: Finding best solution from many possibilities
- **Quantum physics simulation**: Particle interactions, quantum field theory
- **Database search**: Grover's algorithm provides quadratic speedup

## What Quantum Cannot Do Better

- **General-purpose computing**: Web browsing, word processing, most traditional tasks
- **Problems without quantum structure**: Most everyday computational tasks
- **Work around computational complexity**: Can't solve NP-complete problems perfectly
- **Escape fundamental physics limits**: Still bounded by complexity theory

## Current State (2026)

- **Qubit count**: Leading systems have 100-1000 qubits
- **Error rates**: Still too high for most practical applications
- **Decoherence**: Quantum states collapse from environmental noise
- **Timeline**: General-purpose quantum computers likely 10+ years away
- **Practical applications**: Limited to research and simulation
- **Investment**: Billions in R&D from companies, governments, startups

## Key Challenges

- **Decoherence**: Environmental interference destroys quantum states
- **Error correction**: Quantum error correction requires many physical qubits per logical qubit
- **Scaling**: Building systems with millions of stable qubits is extremely difficult
- **Temperature**: Most quantum computers require near absolute zero operation
- **Cost**: Quantum hardware is extraordinarily expensive

## Why It Matters

- **Cryptography threat**: Quantum computers could break current encryption
- **Scientific advancement**: Simulating quantum systems enables new materials and drugs
- **Optimization**: Many real-world problems could be solved exponentially faster
- **Geopolitical**: Countries race to achieve "quantum advantage"

## Key people

- **Richard Feynman** — Proposed quantum computing concept
- **Peter Shor** — Shor's algorithm (threatens RSA encryption)
- **Lov Grover** — Grover's algorithm (quantum search)
- **John Preskill** — Contemporary quantum computing researcher; NISQ era leader
- **Quantum company founders**: John Martinis (Google), Hartmut Neven (Google), Rigetti (Rigetti Computing)

## Common misconceptions

1. **"Quantum computers will replace classical computers"** — Quantum computers will complement classical for specific domains, not replace them.

2. **"Quantum computers can solve any problem faster"** — Only certain problem classes benefit from quantum speedup.

3. **"Quantum computers exist and are practical"** — Current quantum computers are experimental research tools, not practical for most applications.

4. **"Quantum encryption is unbreakable"** — Quantum key distribution is theoretically secure, but quantum computers threaten current encryption.

## Connections to other concepts

- [Cryptography](../knowledge/cryptography.md) — Quantum computing threatens current cryptographic systems
- [Shannon's Information Theory](./information-theory.md) — Quantum information is different from classical
- [Transistors](./transistors-and-semiconductors.md) — Qubits are built from superconducting circuits, trapped ions, or photons
- AI/Machine Learning — Quantum machine learning is an emerging field

## Further reading

- *Quantum Computing in the NISQ era* by John Preskill — Contemporary quantum computing landscape
- *The Quantum World* by Kenneth Ford — Quantum mechanics foundations
- IBM Quantum Network documentation — Hands-on quantum programming
- MIT OpenCourseWare Quantum Computing course — Academic introduction

## Sources

- [Quantum Computing - Wikipedia](https://en.wikipedia.org/wiki/Quantum_computing)
- [Quantum vs Classical Computing - TechTarget](https://www.techtarget.com/searchdatacenter/tip/Classical-vs-quantum-computing-What-are-the-differences)
- [What is Quantum Computing - IBM](https://www.ibm.com/think/topics/quantum-computing)
