---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [AI, LLM, knowledge, retrieval, architecture]
---

# RAG — Retrieval-Augmented Generation

**Type:** AI architecture pattern — giving LLMs access to external knowledge

## What it is

Retrieval-Augmented Generation (RAG) solves a critical limitation of large language models: they have fixed knowledge from their training data and can't access real-time or proprietary information. RAG augments LLMs by adding a retrieval step: when answering a question, the system first searches a knowledge base for relevant documents, then feeds those documents into the LLM as context before generating a response.

The pattern is simple but powerful: (1) User asks a question, (2) retriever searches a vector database for relevant documents, (3) documents are added to the prompt as context, (4) LLM generates an answer grounded in those documents. This keeps the LLM accurate and current without retraining.

## Key facts & History

**Core Components:**

1. **Document Preparation:** Source documents (internal docs, knowledge bases, PDFs) are converted into embeddings—numerical vectors that capture semantic meaning. These embeddings are stored in a vector database (Pinecone, Weaviate, Chroma).

2. **Retrieval:** When a query arrives, it's converted to an embedding. The system performs similarity search in vector space to find the most relevant documents.

3. **Augmentation:** Retrieved documents are injected into the prompt. The LLM then generates a response informed by those documents.

4. **Generation:** The LLM produces output grounded in retrieved context rather than hallucinating from training data.

**Advantages:**
- Keeps LLMs updated with current information (market data, company policies, latest research)
- Enables access to proprietary information without exposing raw data to the LLM
- Reduces hallucinations by grounding responses in factual documents
- More cost-effective than fine-tuning for knowledge updates

**Limitations:**
- Retrieval quality determines output quality. If the retriever fails to find relevant documents, the LLM can't help.
- RAG doesn't prevent hallucinations entirely; the LLM can still hallucinate around source material.
- Requires maintaining a current, well-organized knowledge base.

## Applications

**Customer Support:** Retrieve relevant help articles before answering questions
**Enterprise Search:** Ground answers in internal documentation
**Question Answering:** Build Q&A systems over domain-specific documents
**Legal/Finance:** Access precedent documents and regulatory information without training
**Medical:** Reference current medical literature for diagnosis decision support

## Why it matters here

For Conjee building AI systems, RAG is the practical architecture for productionizing LLMs. Rather than training custom models (expensive, time-consuming), RAG lets you leverage off-the-shelf LLMs while injecting domain knowledge via retrieval. It's the bridge between generic LLM capabilities and specific business needs.

## Related pages

- [wiki/interests/artificial-intelligence/concepts/fine-tuning.md](fine-tuning.md) — Alternative approach: adapting models rather than augmenting them
- [wiki/interests/artificial-intelligence/tools/hugging-face.md](../tools/hugging-face.md) — Vector embedding models for RAG
- [wiki/interests/technology/concepts/nodejs.md](../../technology/concepts/nodejs.md) — Building RAG pipelines with Node.js backends

## Sources

- [RAG Overview — AWS](https://aws.amazon.com/what-is/retrieval-augmented-generation/)
- [Retrieval-Augmented Generation Survey — arXiv](https://arxiv.org/abs/2312.10997)
