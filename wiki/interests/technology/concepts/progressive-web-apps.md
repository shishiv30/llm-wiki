---
type: interest
created: 2026-05-01
updated: 2026-05-01
sources: 0
tags: [stub, technology, webdev]
---

# Progressive Web Apps (PWA)

**Category:** [Technology](../../../technology/_index.md)

## What it is
Progressive Web Apps (PWA) are web applications that combine web platform technologies to provide a user experience like that of platform-specific apps. They run on multiple platforms and devices from a single codebase, can be installed on a device, operate while offline and in the background, and integrate with the device and other installed apps. PWAs blur the line between web and native by offering native app-like capabilities without requiring app store distribution.

## Key ideas
- **Service workers:** Programmable network proxies that intercept HTTP requests, enable offline functionality through caching, and allow apps to work reliably even without connectivity
- **Web app manifest:** Provides metadata the browser needs to install a PWA (app name, icon, start URL, display mode)
- **HTTPS requirement:** Ensures secure communication and is foundational to PWA security model
- **Installation prompt:** Modern browsers (Chrome, Edge, Firefox) display an install prompt on the home screen without requiring service workers on some platforms
- **Offline-first design:** Apps cache resources during use and serve them from cache when offline, enabling uninterrupted functionality
- **Background sync & push notifications:** PWAs can sync data in the background and send push notifications like native apps

## How it works
A PWA requires at minimum a manifest file and service worker. When a user visits a PWA site, the browser detects the manifest and offers an install option. The service worker acts as an intermediary, caching resources intelligently based on network conditions. On subsequent visits or when offline, the service worker serves cached content, preventing blank screens and providing a seamless experience.

## Use cases & examples
- **Mortgage calculators and financial tools:** Lower's mortgage calculator could use PWAs for offline functionality while browsing rates, work across devices, and install to home screen for quick access
- **Weather and news apps:** Content-heavy apps that benefit from caching and offline access
- **E-commerce:** Reduced load times and offline product browsing for better conversion
- **Real-time collaboration:** Google Sheets and Office 365 use WASM and PWA techniques for offline editing with background sync
- **Gaming and media:** Spotify and Stadia use PWAs for installable, native-like experiences

## Browser & tooling support
As of 2025, PWA features are supported across Chrome, Firefox (143.0+), Safari, Brave, and Edge. Service worker adoption has grown to 18.9% of sites; manifest adoption is around 9%. Tooling: Create React App, Next.js, Angular, and Workbox provide built-in PWA support. Frameworks increasingly include service worker generation and manifest templates.

## How it applies to Conjee
As a frontend engineer at Lower Mortgage using React and TypeScript, PWAs are directly relevant to improving mortgage calculator and product UX. Building a PWA for the mortgage calculator would enable users to explore rates offline, install the tool to their home screen for quick access, and receive push notifications about rate updates. Implementing offline-first PWAs with service workers and manifests aligns with modern React patterns and meets user expectations for web app reliability.

## Related pages
[Technology Index](../../../technology/_index.md)
[WebAssembly](webassembly.md)

## Sources
[MDN Web Docs: Progressive Web Apps](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
[Web Almanac 2025: PWA](https://almanac.httparchive.org/en/2025/pwa)
[MDN: Service Workers](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/What_is_a_progressive_web_app)
