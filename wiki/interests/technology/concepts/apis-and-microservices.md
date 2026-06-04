---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [intellectual, technology, concept]
---

# APIs & Microservices

**Field:** Software Architecture, Web Development, Systems Design

## What it is

APIs (Application Programming Interfaces) are contracts that define how different software components communicate. Microservices are an architectural style where applications are composed of small, independent, loosely-coupled services that each handle a specific business function. Modern web apps are typically built as microservices communicating through APIs. Rather than one monolithic codebase, a microservices architecture breaks the application into many small services that can be developed, deployed, and scaled independently.

## The core idea (ELI5)

Imagine a restaurant as one large monolith—one chef does everything: cooking, serving, managing inventory, accounting. If the restaurant is busy, the whole operation slows. Microservices is like having specialized small restaurants: one focuses on pizza, another on salads, another on desserts. Each is independent, can handle its own volume, and can improve without affecting others. They communicate through menus (APIs) telling each other what they need.

## Key principles / laws / equations

- **Single responsibility**: Each microservice does one thing well
- **Loose coupling**: Services are independent; changes in one don't require changes in others
- **High cohesion**: Related functionality is grouped together
- **Independently deployable**: Each service can be deployed without deploying others
- **Scalable**: Individual services can be scaled without scaling the entire application
- **Fault isolation**: If one service fails, others continue functioning

## API Styles

- **REST (Representational State Transfer)**: Uses HTTP methods (GET, POST, PUT, DELETE) with resources represented as URLs
- **GraphQL**: Query language allowing clients to request exactly the data they need
- **gRPC**: High-performance RPC framework using protocol buffers for efficient serialization
- **SOAP**: XML-based protocol (older, less common today)

## Why it matters

Microservices enable:
- **Independent development**: Teams can work on different services without coordination
- **Easy scaling**: Scale only the services that need it, reducing infrastructure costs
- **Technology diversity**: Different services can use different languages/databases optimized for their domain
- **Faster deployment**: Services can be deployed independently, enabling rapid iteration
- **Resilience**: Service failures don't bring down the entire system
- **Organizational alignment**: Services can map to organizational teams (Conway's Law)

## Key people

- **Sam Newman** — Microservices architect, book author, thought leader
- **Chris Richardson** — Microservices patterns expert
- **Martin Fowler** — Pioneering architectural patterns including microservices
- **Neal Ford** — Architecture and microservices innovator

## Common misconceptions

1. **"Microservices solve all problems"** — Microservices add complexity (distributed systems, network latency). They're best for large, complex applications.

2. **"All services must be tiny"** — Services should be "right-sized" for their domain, not artificially small.

3. **"Microservices are free"** — Operational complexity, network overhead, and testing challenges increase costs.

4. **"Monoliths are always bad"** — Small to medium applications benefit from monolithic architecture's simplicity.

## Connections to other concepts

- [Version Control](./version-control.md) — Each microservice typically has its own repository
- [Containerization](./containerization.md) — Services often deployed as containers
- [APIs & REST](./apis-and-microservices.md) — Microservices communicate through APIs
- DevOps/CI-CD — Automated deployment of independent services

## Further reading

- *Building Microservices* by Sam Newman — Authoritative guide to microservices architecture
- *Designing Data-Intensive Applications* by Martin Kleppmann — Distributed systems foundations
- Martin Fowler's microservices articles — Influential architectural patterns
- *API Design Rulebook* by Mark Masse — REST API design principles

## Sources

- [Microservices Pattern - microservices.io](https://microservices.io/patterns/microservices.html)
- [Microservices vs APIs - AWS](https://aws.amazon.com/compare/the-difference-between-microservices-and-apis/)
- [Microservices Architecture - Microsoft Learn](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices)
