---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 2
tags: [intellectual, technology, concept]
---

# Cloud Computing and Distributed Systems

**Field:** Infrastructure, Systems Architecture

## What it is

**Cloud computing** is the delivery of computing services (servers, storage, databases, software, networking) over the internet ("the cloud") rather than owning and operating physical hardware. Distributed systems are collections of independent computers that work together to achieve a common goal, communicating via networks. Cloud platforms (AWS, Google Cloud, Azure) provide abstraction over underlying hardware complexity.

## Key ideas

- **Infrastructure as a Service (IaaS):** Rent computing resources (virtual machines, storage, networks). You manage OS and above; provider manages hardware. Examples: EC2, Compute Engine, Azure VMs.
- **Platform as a Service (PaaS):** Higher-level abstraction; deploy code and the platform handles scaling, databases, etc. Examples: Heroku, Cloud Foundry, App Engine.
- **Software as a Service (SaaS):** Fully managed applications accessed via web browser. Examples: Salesforce, Google Workspace, Slack.
- **Containers & Orchestration:** Docker packages applications with dependencies; Kubernetes manages containers at scale across multiple machines. Standard deployment model in 2026.
- **Microservices Architecture:** Breaking large applications into small, independently deployable services that communicate via APIs. Enables scaling, independent development teams, technology diversity.
- **Serverless / Functions-as-a-Service:** Write functions that execute in response to events; cloud provider handles infrastructure, scaling, billing. Examples: AWS Lambda, Google Cloud Functions, Azure Functions.
- **Distributed Systems Challenges:** Networks can fail; computers can crash; data must be consistent across replicas. Solutions: replication, consensus algorithms (Raft, Paxos), distributed transactions.
- **Eventually Consistent Databases:** NoSQL databases (MongoDB, Cassandra) sacrifice immediate consistency for availability and partition tolerance (CAP theorem). Applications must handle eventual consistency.

## Why it matters

- **Cost:** Pay for what you use; no upfront capex for hardware
- **Scalability:** Instantly add resources as demand increases; auto-scaling responds to traffic
- **Reliability:** Distributed systems and redundancy improve uptime; disaster recovery is simpler
- **Developer Productivity:** Managed services reduce operational burden; teams focus on product logic
- **Global Reach:** Deploy applications worldwide with CDNs and distributed data centers
- **Innovation Speed:** Cloud platforms provide cutting-edge tools (AI/ML APIs, managed databases) instantly

## Key people involved

- **Eric Brewer:** Proposed CAP theorem; early figure in distributed systems theory
- **Leslie Lamport:** Pioneered distributed algorithms; Paxos consensus algorithm
- **Jeff Bezos:** Founded AWS (2006); pioneered cloud computing at scale
- **Andy Jassy:** Led AWS growth; now Amazon CEO; shaped cloud computing industry
- **Satya Nadella:** Microsoft Cloud/Azure under his leadership; enterprise cloud success
- **Urs Hölzle:** Google infrastructure architect; shaped Google Cloud Platform

## How it connects to other concepts

- **Containerization (Docker, Kubernetes):** Container orchestration is the standard way to deploy applications in the cloud
- **Microservices:** Cloud enables microservices architecture; deployed via containers/Kubernetes
- **Databases:** Cloud offers managed databases (RDS, Cloud SQL, Firestore) reducing operational burden
- **Monitoring & Observability:** CloudWatch, Stackdriver, Datadog monitor distributed systems
- **Networking & CDNs:** CloudFlare, Akamai provide global distribution and DDoS protection
- **Infrastructure-as-Code:** Terraform, CloudFormation define cloud infrastructure declaratively

## Further reading

1. **"Designing Data-Intensive Applications"** (Kleppmann) — Comprehensive treatment of distributed systems, databases, and architecture
2. **"The Phoenix Project"** (Gene Kim et al.) — Novel teaching DevOps and cloud thinking
3. **Cloud provider documentation:** AWS, Google Cloud, Azure have excellent tutorials

## Sources

- [Kubernetes vs Docker - Atlassian](https://www.atlassian.com/microservices/microservices-architecture/kubernetes-vs-docker)
- [Cloud-Native Microservices, Kubernetes & CI/CD - Coursera](https://www.coursera.org/specializations/packt-cloud-native-microservices-kubernetes-ci-cd)
