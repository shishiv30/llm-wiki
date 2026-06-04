---
type: knowledge
created: 2026-05-01
updated: 2026-05-01
sources: 0
tags: [ai, workflow, tools, productivity, frontend, development]
---

# AI Tools Workflow

**Type:** tool — personal playbook for using AI tools in frontend development and knowledge work

---

## Tools I use

**Cursor IDE** — AI-first code editor forked from VS Code. Native chat for asking questions about my codebase, Composer for multi-file edits (cmd+K), extended context windows (272k tokens), and autonomous agent mode for debugging. My primary editor for new features and refactors.

**GitHub Copilot** — Code completion assistant in VS Code or JetBrains IDEs. GPT-4o-powered suggestions for boilerplate, tests, and routine patterns. Particularly strong at React component stubs, API integration, and CSS fixes. Free tier provides 2,000 completions and 50 chat messages per month.

**Claude** — LLM for complex reasoning, research synthesis, code review with architectural depth, drafting (emails, docs, RFCs), and debugging non-obvious logic errors. Stronger than other models at multi-step reasoning and explaining design trade-offs. This wiki itself is a Claude + Cowork workflow artifact.

**GitHub Copilot Chat** — Conversational interface to Copilot; good for quick "what does this function do?" questions without context-switching, but less reliable for deep refactoring suggestions than full Claude reasoning.

---

## How I use each tool

**Cursor** is my go-to for hands-on coding. When I'm building a new feature, I:
1. Write a clear comment describing the intent
2. Use cmd+K (inline edits) for focused changes or Composer for multi-file refactors
3. Ask the chat for architecture questions ("should this be a custom hook or context?")
4. Use agent mode to debug failing tests or run a quick scan of the codebase

**Copilot** fills the gaps. When I'm in VS Code or switching between IDEs, Copilot's completions are fast enough that I don't break flow. It excels at generating test stubs, API integration boilerplate, and state management reducer patterns. I rarely accept suggestions verbatim—I treat them as a starting point to adapt.

**Claude** is for the hard thinking. When I'm stuck on a design decision ("how do I handle loading states across 5 async queries?"), I paste the relevant code, ask for options with trade-offs, and synthesize the answer back into my work. Claude also powers my documentation—I draft RFCs and design docs with Claude, then polish them.

**This wiki itself** is a Claude + Cowork workflow. Each session, I ingest journal entries or design notes, and Claude helps me synthesize them into structured wiki pages with cross-links and patterns. Over time, the wiki becomes a queryable personal knowledge base. I ask Claude "what do I know about X?" and it synthesizes an answer from multiple wiki pages. This is eating my own AI-assisted dog food: using LLMs not just for code, but for thinking.

---

## This wiki as an AI workflow

This wiki is a meta-example of AI tools in action. I'm not just using AI to code—I'm using Claude to externalize my thinking and build a queryable knowledge base about my own goals, patterns, and interests. Each time I ingest a journal entry or article, Claude reads it, finds connections to existing pages, and updates the wiki. The wiki becomes a reflection of how I think and what matters to me, built with AI assistance rather than by hand. This is the future of personal productivity: AI as a thinking partner, not just a code generator.

---

## Prompt patterns that work

**"Explain this like I'm a senior engineer reviewing it"** — Forces clear reasoning about why a design choice was made, not just what it does. Good for catching over-engineered solutions or missing edge cases.

**"What are the failure modes of this approach?"** — Shifts focus from "does it work?" to "when will it break?" Catches assumptions I'm not aware of.

**"Give me 3 options with trade-offs"** — Prevents analysis paralysis. Claude usually structures the answer as (simple, pragmatic, flexible) or (quick, correct, testable), making trade-offs explicit.

**"Review this for React anti-patterns"** — Targets frontend-specific mistakes: unnecessary re-renders, missing dependencies in useEffect, prop drilling that could be context, key misuse in lists. Better than generic code review.

**"What's the simplest way to do this?"** — AI models often go nuclear (adding abstractions, patterns, libraries). This prompt anchors the discussion to minimal viable solutions.

---

## Watch-outs / limitations

**Hallucination on specific APIs** — Claude and Copilot sometimes invent function signatures or module exports that don't exist. Always verify against docs before using generated code, especially for unfamiliar libraries.

**Over-relying on AI for architecture** — AI is great at local optimization (refactoring a component, suggesting patterns) but weak at system-level design decisions. I don't ask Claude to design my entire data flow; I use it to validate or pick between options I've already sketched.

**Context drift in long conversations** — After 30+ exchanges in a single chat, even Claude starts forgetting what was established 20 turns ago. Start fresh conversations for new problems; don't try to evolve a single thread indefinitely.

**AI code that passes but doesn't fit the style** — Generated code often works but doesn't match the codebase's conventions (naming, error handling, testing style). Always review generated code against the project's patterns before merging.

---

## Related pages

- [Artificial Intelligence](../interests/artificial-intelligence/_index.md) — Concepts, tools, and figures in AI; includes pages on Cursor IDE, GitHub Copilot, and other tools I use
- [Technology](../interests/technology/_index.md) — Frontend frameworks (React, TypeScript, Node.js) that AI tools assist with
- [Overview](../overview.md) — Wiki metadata; this workflow itself is an example of AI-assisted knowledge management

---

## Sources

No raw sources — synthesized from daily usage at Lower Mortgage, Cursor docs, GitHub Copilot experience, and personal experimentation with Claude in Cowork mode.
