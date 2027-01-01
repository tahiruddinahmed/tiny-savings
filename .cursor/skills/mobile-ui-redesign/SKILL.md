---
name: mobile-ui-redesign
description: Redesigns web interfaces into mobile-first, app-like UIs using shadcn/ui components, Lucide icons, and smooth CSS transitions. Use when asked to redesign an app for mobile, make a page feel like a native mobile app, or polish UI/UX with shadcn components, icons, and transitions.
disable-model-invocation: true
---

# Mobile UI Redesign

Redesign web views from the perspective of a senior front-end engineer and UI/UX designer so they feel like a cohesive, native-quality mobile app while preserving existing business logic and data persistence.

## Workflow

1. **Audit the existing app**: Read the main component, stylesheet, and `package.json` to preserve all state, validation, storage keys, accessibility labels, and routing behavior.
2. **Ensure UI primitives exist**: Check `components.json` and install only the `shadcn/ui` components needed (e.g., `card`, `button`, `input`, `textarea`, `progress`, `badge`, `separator`) plus `lucide-react` icons.
3. **Align theme tokens**: Map the app's brand palette into semantic CSS variables (`--background`, `--foreground`, `--card`, `--primary`, `--secondary`, `--muted`, `--border`, `--ring`) so Tailwind utilities and shadcn components share one cohesive theme.
4. **Build the mobile-app shell**:
   - Constrain desktop preview to a centered mobile column (`max-w-md mx-auto min-h-dvh`) with subtle elevation on larger screens.
   - Use a compact sticky top header with brand icon, title, and contextual badge/action.
   - Provide a fixed bottom tab bar with safe-area padding (`pb-[env(safe-area-inset-bottom)]`), clear icons, concise labels, and an active indicator.
   - Keep body content clear of the fixed bottom nav (`pb-24`).
5. **Apply UX & interaction polish**:
   - Use minimum `44px` touch targets for buttons, tabs, and grid cells.
   - Give primary actions clear visual hierarchy (`default` primary, `secondary`/`outline` supporting, `destructive`/ghost for removal).
   - Add crisp, respectful transitions (tab fade/slide-in, button press scale `active:scale-[0.97]`, animated progress fills) wrapped with `prefers-reduced-motion` support.
   - Use `tabular-nums` for currency, counters, streaks, and progress readouts.
   - Show contextual empty states and inline status banners with icons (`role="status"`).
6. **Verify**: Run `npm run build` and confirm zero errors.

## Guidelines

- Keep all existing functionality, validation rules, and `localStorage` schemas intact unless asked to change them.
- Avoid overengineering: do not add heavy animation libraries or routers when Tailwind CSS transitions and existing state/hash routing suffice.
- Maintain WCAG AA contrast and visible keyboard focus rings (`focus-visible:ring`).
