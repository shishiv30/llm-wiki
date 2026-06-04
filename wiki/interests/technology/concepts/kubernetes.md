---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [devops, containers, orchestration, production, scaling]
---

# Kubernetes

**Type:** Container orchestration platform — scale microservices in production

## What It Is

Kubernetes (K8s) automates deployment, scaling, and management of containerized applications across clusters of machines. Rather than manually managing servers and containers, you declare desired state (run 5 replicas of this service), and Kubernetes ensures actual state matches desired state—automatically handling failures, scaling, and updates.

Kubernetes is the industry standard for running containerized applications at scale.

## Core Concepts

**Containers:** Standardized, isolated environments (Docker) packaging application code and dependencies. Containers are lightweight, reproducible, and fast to start.

**Pods:** Smallest Kubernetes unit; wraps one or more containers. Usually one container per pod, but related containers can share networking.

**Services:** Expose pods to internal cluster or external internet. Handle load balancing across multiple pod replicas.

**Deployments:** Declare desired state (run 5 replicas of app v1.2); Kubernetes manages the actual pods.

**Namespaces:** Logical partitioning of cluster; isolate teams or environments (dev, staging, prod).

## Key Features

**Self-Healing:** If a container crashes, Kubernetes restarts it. If a node fails, Kubernetes reschedules pods to healthy nodes. Cluster self-repairs.

**Autoscaling:** Automatically add or remove pod replicas based on CPU usage or custom metrics. Handle traffic spikes without manual intervention.

**Rolling Updates:** Deploy new versions without downtime. Gradually shift traffic from old pods to new ones; rollback automatically if health checks fail.

**Storage Management:** Persistent volumes survive pod restarts; storage can be shared across pods or exclusive to one.

**Resource Management:** Specify CPU and memory limits. Kubernetes packs pods efficiently onto nodes.

## Why It Matters

For Conjee or any engineer deploying applications at scale:
- **Reliability:** Kubernetes ensures your application stays running despite failures
- **Efficiency:** Automatic resource packing reduces infrastructure costs
- **Velocity:** Easy deployments enable rapid iteration and A/B testing
- **Observability:** Built-in metrics, logging, and health checks

## Adoption

Kubernetes is nearly universal in enterprise environments and increasingly common in startups. Cloud providers (AWS EKS, Google GKE, Azure AKS) offer managed Kubernetes, simplifying operations.

## Learning Curve

Kubernetes has significant complexity; teams typically dedicate a person or team to DevOps/platform engineering. However, managed Kubernetes services reduce complexity for small teams.

## Related pages

- [wiki/interests/technology/concepts/nodejs.md](nodejs.md) — Node.js services run in Kubernetes
- [wiki/interests/artificial-intelligence/tools/tensorflow.md](../../artificial-intelligence/tools/tensorflow.md) — Distributed ML training uses Kubernetes
- [wiki/interests/technology/companies/amazon-web-services.md](../companies/amazon-web-services.md) — AWS EKS runs Kubernetes

## Sources

- [Kubernetes Official](https://kubernetes.io/)
- [Container Orchestration with Kubernetes — Azure Learn](https://learn.microsoft.com/en-us/azure/architecture/microservices/design/orchestration)
