---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [programming, JavaScript, typing, Microsoft]
---

# TypeScript

**Type:** Programming language — typed superset of JavaScript

## What It Is

TypeScript is JavaScript with static type annotations. Regular JavaScript code is valid TypeScript; you simply add optional type information to catch bugs at development time rather than runtime. TypeScript transpiles to clean JavaScript that runs in any browser or Node.js environment.

Example:
```typescript
function greet(name: string): string {
  return "Hello, " + name;
}
// TypeScript catches this error before runtime:
greet(42);  // ERROR: Argument of type 'number' is not assignable to parameter of type 'string'
```

Without types, this bug goes undetected until someone actually calls the function with a number.

## Key Features

**Type Annotations:** Declare types for parameters, return values, variables
**Interfaces:** Define object shapes; catch structural mismatches
**Generics:** Write reusable type-safe functions and components
**Type Inference:** TypeScript often figures out types automatically
**Gradual Adoption:** Add types incrementally to existing JavaScript projects

## Development History

**Creation:** Anders Hejlsberg (creator of C# and Delphi) led TypeScript's development at Microsoft
**Release:** October 2012 (public release after 2 years of internal development)
**Motivation:** JavaScript lacks compile-time checks; large codebases become fragile. TypeScript fills this gap for teams building large applications.

## Adoption in Modern Frontend

TypeScript is now standard in modern frontend development. React projects use TypeScript; Vue and Angular default to it; even JavaScript-first frameworks recommend TypeScript. The ecosystem has fully adopted types.

**Why:** For Conjee building UIs, TypeScript catches bugs early. Refactoring becomes safer—the type system ensures you update all call sites. Component props are documented via types.

## Relation to React

React components with TypeScript enable strong typing of props and state:
```typescript
interface ButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;  // optional prop
}

function Button({ label, onClick, disabled }: ButtonProps) {
  return <button onClick={onClick} disabled={disabled}>{label}</button>;
}
```

TypeScript ensures callers provide required props and pass the correct types.

## Related pages

- [wiki/interests/technology/concepts/react.md](react.md) — Uses TypeScript extensively
- [wiki/interests/artificial-intelligence/tools/github-copilot.md](../../artificial-intelligence/tools/github-copilot.md) — Copilot's type awareness improves with TypeScript

## Sources

- [TypeScript Official](https://www.typescriptlang.org/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
