---
type: knowledge
created: 2026-05-01
updated: 2026-05-01
sources: 0
tags: [frontend, react, typescript, work]
---

# React Patterns

**Type:** framework

## Patterns I use / want to internalize

### Compound Components
Components that work together as a unit (Button + Icon, Card + Header + Body). Decouples the DOM tree from the component API. Especially useful for flexible form layouts and card-based UIs at Lower.
- Pro: Users compose the pieces they need; I don't have to guess all the prop combinations.
- Con: Component responsibility becomes implicit — worth documenting with TypeScript generics.
- When: Form fields, modals, card layouts, anything with a "header/body" split.

### Custom Hooks for Shared Logic
Extract state and side effects into `useCustom()` — makes logic reusable and testable outside of UI.
- Examples: `useFetchWithCache()`, `useDebounce()`, `useLocalStorage()`, `useIsVisible()` (for lazy loading)
- Gotcha: Return stable references (`useCallback`, `useMemo`) so dependents don't re-render unnecessarily.
- At Lower: Lots of API calls and form state that should live in hooks, not scattered through components.

### Context + useReducer for Complex State
For multi-level prop drilling (e.g., auth state, theme, feature flags). Pairs better with TypeScript than redux for medium-sized trees.
- Use `useReducer` instead of `useState` if state shape is complex or has dependent fields.
- Avoid Context Hell: Only create contexts for data that changes infrequently (auth, theme, config).
- When NOT: single pieces of state, or state that changes every render (form inputs).

### Render Props vs. Hooks Trade-off
Hooks are cleaner and more composable, but render props can be easier to test and reason about in complex component trees. I default to hooks; only use render props if I'm wrapping a third-party component library.

### Code Splitting & Lazy Loading
Use `React.lazy()` + `<Suspense>` for route-based splits (each page loads its own bundle). Smaller initial JS = faster First Contentful Paint.
- Setup: `const Page = lazy(() => import('./Page'))` with a Suspense boundary.
- Be careful: lazy components can't be used server-side (if using Next.js, use `next/dynamic` instead).

### Memoization: `useMemo` & `useCallback`
Only memoize when I have evidence of the problem (React DevTools profiler shows wasted renders). Most of the time, React's default shallow diff is fast enough.
- `useCallback`: Memoize a function reference so it doesn't become a new function every render.
- `useMemo`: Memoize expensive computations (e.g., filtering a large list, sorting, parsing JSON).
- Gotcha: If the dependency array has objects or functions, you've created a new problem.

### Controlled vs. Uncontrolled Components
Controlled: React state is the source of truth (form input → state → render). Uncontrolled: DOM is the source of truth (useful for file inputs, integrating third-party libs).
- Default: Controlled. Uncontrolled only when integrating with non-React code or for file inputs.
- Mixed: Sometimes I control the value but let the input handle its own focus state.

### Error Boundaries
Class component that catches errors in child render/lifecycle. Falls back to a UI instead of white-screening.
- Gotcha: Only catches render errors, not event handlers or async errors. Wrap those in try/catch at the call site.
- At Lower: Critical for form submissions and data-heavy pages.

## TypeScript integration notes

- **Generic components:** `<Select<T> options: T[], onSelect: (T) => void>` — lets consumers specify the option type.
- **Discriminated unions for props:** Instead of `interface Props { variant: 'button' | 'link'; href?: string }`, use separate types:
  ```typescript
  type ButtonProps = { variant: 'button'; onClick: () => void };
  type LinkProps = { variant: 'link'; href: string };
  type Props = ButtonProps | LinkProps;
  ```
  This forces consumers to provide the right props for the variant.
- **`as const` for enums:** `const sizes = { sm: 'sm', md: 'md' } as const; type Size = typeof sizes[keyof typeof sizes];`
- **Avoid `any`:** Type `unknown` instead and narrow with type guards. Forces intentional handling.

## Performance checklist

- **Core Web Vitals targets:** LCP <2.5s, FID <100ms, CLS <0.1. Watch these in Lighthouse and PerformanceObserver.
- **React DevTools Profiler:** Record a session, look for renders that take >16ms (60fps budget). Check if the component re-rendered for a reason.
- **Re-render traps:** Check if I'm creating new objects/arrays inline (`{ foo: bar }`, `[item, ...rest]`). Hoist them or memoize.
- **Bundle size:** Use `npm run build` and inspect with `webpack-bundle-analyzer`. Lazy-load routes and large libraries.

## Things I always look up (but shouldn't have to)

- **useEffect dependency arrays:** If I depend on a value, include it. If I don't include it, I'll get stale closures. Linter helps, but I still second-guess myself.
- **forwardRef + TypeScript:** Generic forwardRef is still awkward. Pattern: `forwardRef<HTMLButtonElement, Props>((props, ref) => ...)`.
- **Key prop gotchas:** `key={index}` breaks if the list reorders — use a stable ID. Omitting key can cause state to stick to the wrong element.

## Related pages

- [technology/_index.md](../interests/technology/_index.md) — tech interests hub; links to TypeScript, Node.js, GraphQL, Core Web Vitals
- [interests/technology/react.md](../interests/technology/react.md) — React interest page (to be created)
- [interests/technology/typescript.md](../interests/technology/typescript.md) — TypeScript integration and patterns
- [interests/technology/node-js.md](../interests/technology/node-js.md) — Backend integration with React (APIs, SSR)
- [interests/technology/core-web-vitals.md](../interests/technology/core-web-vitals.md) — Performance metrics for frontend

## Sources

No raw sources — synthesized from React docs, TypeScript handbook, production experience at Lower Mortgage and Movoto, and React DevTools profiler best practices.
