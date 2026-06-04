---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 1
tags: [performance, web, Google, metrics, SEO]
---

# Core Web Vitals

**Type:** Performance metrics — Google's measure of user experience

## What They Are

Core Web Vitals are three key performance metrics that Google uses to evaluate how well a website delivers user experience. They measure loading performance, interactivity, and visual stability—the aspects of performance that users notice most.

## The Three Metrics

**1. Largest Contentful Paint (LCP)**
- Measures loading performance: when the largest visible element appears on screen
- Threshold: 2.5 seconds or less is "good"
- Optimizations: optimize images, reduce server response time, defer non-critical JavaScript

**2. Interaction to Next Paint (INP)**
- Measures interactivity: how responsive the page is to user clicks, taps, keyboard input
- Threshold: 200ms or less is "good"
- Optimization: reduce JavaScript execution time, use Web Workers for heavy computation
- NEW (March 2024): Replaced First Input Delay (FID); INP is more comprehensive, measuring all interactions during the entire session

**3. Cumulative Layout Shift (CLS)**
- Measures visual stability: unexpected layout shifts as content loads
- Threshold: 0.1 or less is "good"
- Optimizations: reserve space for ads/images, avoid inserting content above existing content

## Why Google Cares

**User Experience:** These metrics directly correlate with user satisfaction. Fast loading, responsive interaction, stable layout = good experience.

**SEO Impact:** Starting March 2024, Core Web Vitals are ranking factors in Google Search. Sites with poor metrics rank lower. This incentivizes optimization.

## The INP Change (March 2024)

**Why:** Chrome usage data shows users spend 90% of time on a page AFTER it loads. FID only measured the first interaction. INP measures all interactions, capturing a more realistic user experience.

**What Changed:** Instead of just measuring first click latency, INP tracks the longest interaction (while ignoring outliers). This reveals overall responsiveness throughout the session.

## For Conjee

As a frontend engineer, optimizing Core Web Vitals is part of the job. Lower Mortgage's website needs strong metrics to rank well in search and provide good UX. Conjee's work likely involves:
- Analyzing current metrics with PageSpeed Insights
- Identifying bottlenecks (slow third-party scripts, unoptimized images)
- Implementing fixes (code splitting, lazy loading, image optimization)
- Monitoring metrics in production

## Tools

**PageSpeed Insights:** Free Google tool; runs your URL and shows LCP, INP, CLS + recommendations
**Web Vitals Library:** JavaScript library to measure metrics in production
**Chrome DevTools:** Built-in performance profiling
**Lighthouse:** Automated auditing tool for performance, accessibility, SEO

## Related pages

- [wiki/interests/technology/concepts/react.md](react.md) — React optimization techniques for Web Vitals
- [wiki/interests/technology/concepts/nodejs.md](nodejs.md) — Server-side rendering improves LCP

## Sources

- [Core Web Vitals — web.dev](https://web.dev/articles/vitals)
- [INP Replaces FID — Google Search Central](https://developers.google.com/search/blog/2023/05/introducing-inp)
