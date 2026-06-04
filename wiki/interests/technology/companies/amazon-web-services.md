---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [cloud, AWS, infrastructure, EC2, S3, serverless]
---

# Amazon Web Services (AWS)

**Type:** Cloud platform — Amazon's dominant cloud infrastructure provider

## Overview

AWS is the leading cloud service provider, offering 200+ services for computing, storage, networking, databases, analytics, machine learning, and more. AWS dominates the cloud market with approximately 32% market share, followed by Microsoft Azure (23%) and Google Cloud (10%).

## Core Services

**EC2 (Elastic Compute Cloud)**
- Virtual machines on demand
- Choose instance types optimized for different workloads (compute-optimized, memory-optimized, GPU-enabled)
- Pay for what you use; scale up or down instantly
- Foundational AWS service; building block for most applications

**S3 (Simple Storage Service)**
- Object storage: store and retrieve any amount of data
- Designed for 99.999999999% (11 nines) durability
- Multiple storage classes: Standard (frequent access), Intelligent-Tiering (automatic cost optimization), Glacier (archival)
- Serves static website content, backups, data lakes

**Lambda**
- Serverless computing: upload code, Lambda runs it without managing servers
- Pay only for execution time (charged per 100ms)
- Auto-scales from zero to thousands of concurrent executions
- Ideal for event-driven workloads: processing uploads, responding to API requests, scheduled tasks

**RDS (Relational Database Service)**
- Managed database service
- Supports PostgreSQL, MySQL, MariaDB, Oracle, SQL Server, Amazon Aurora
- Handles backups, patching, failover automatically
- Reduces operational burden compared to self-managed databases

**Additional Services:**
- **VPC:** Virtual networking; isolate resources
- **IAM:** Identity and Access Management; control who can access what
- **CloudFormation:** Infrastructure-as-code; define infrastructure declaratively
- **CloudWatch:** Monitoring, logging, alarms
- **RDS, DynamoDB, ElastiCache:** Data persistence
- **SQS, SNS:** Message queues and notifications

## 2024 Adoption

According to surveys, EC2 is the most critical AWS service (essential for most deployments). However, RDS, S3, and Lambda are equally important—they form the backbone of modern cloud applications.

## Why AWS Dominates

**First Mover:** AWS launched in 2006, years ahead of competitors; established ecosystem and pricing power
**Breadth:** 200+ services; whatever you need probably exists in AWS
**Reliability:** Enterprise-grade reliability; works at massive scale
**Global Reach:** 30+ regions worldwide; deploy globally with data sovereignty controls

## For Conjee

AWS knowledge is valuable for frontend engineers wanting full-stack capabilities. Understanding EC2 for running servers, S3 for asset hosting, Lambda for serverless APIs, and RDS for databases enables Conjee to build end-to-end applications. Lower Mortgage likely uses AWS for infrastructure.

## Cost Consideration

AWS pricing is complex—can be surprisingly expensive if not optimized. Organizations need dedicated cost management and reserved instance planning.

## Related pages

- [wiki/interests/technology/concepts/kubernetes.md](kubernetes.md) — AWS EKS runs Kubernetes on AWS
- [wiki/interests/artificial-intelligence/tools/tensorflow.md](../../artificial-intelligence/tools/tensorflow.md) — Training models on AWS using EC2/SageMaker
- [wiki/interests/technology/concepts/nodejs.md](../concepts/nodejs.md) — Running Node servers on EC2 or Lambda

## Sources

- [AWS Official](https://aws.amazon.com/)
- [Understanding AWS Core Services — QAInsights](https://qainsights.com/understanding-aws-core-services-ec2-s3-rds-and-lambda/)
