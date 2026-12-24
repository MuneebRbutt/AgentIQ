# ADR-0013: Dashboard design system and redesign

- **Status:** Replaced by ADR-0018 (semantic tokens, §1, and the unsaved-changes guard, §6, are still in force)
- **Date:** 2026-12-07
- **Requirements:** FR-08-01…07, FR-08-03, FR-10-02, NFR02-01/02; amends ADR-0008 (decisions 1 and "no charts")

## Context

ADR-0008 built every operator screen on the M1–M8 APIs with a handful of shared
components. The dashboard needs to read as a finished
product: one consistent look in light and dark, loading, empty and error states on every
screen, confirmations before destructive actions, and a way to *show* the multi-agent
pipeline rather than describe it. The backend and its API contract stay as they are.

## Decisions

### 1. Tokens, not palette classes

`src/index.css` defines semantic tokens as CSS variables (`--canvas`, `--surface`,
`--line`, `--ink`, `--ink-2/3`, `--brand`, `--good/warn/bad/info` and their `-soft`
tints, `--series-1…4`) with a light set on `:root` and a dark set on `.dark`. Tailwind v4
maps them to utilities (`bg-surface`, `text-ink-2`, `border-line`, `bg-brand`...), so
components never name a raw colour and dark mode is designed rather than inverted.
Dark mode is a class on `<html>` chosen by the operator (light, dark or the system
setting, `lib/theme.ts`), applied before first paint by a script in `index.html`.

Look ("Switchboard"): calm neutral surfaces, one brand colour (signal teal `#0F7B6C`,
`#3CC4AE` in dark) used for primary actions and the current place only; status colours
only for state, always with a dot or label; Inter with tabular figures.

### 2. Components in `components/ui/`

`ui.tsx` is replaced by a folder: Button/IconButton/ButtonLink, Field/Input/Select/
Textarea, Badge/StatusPill, Card/PageHeader/Detail, Notice/ErrorState/EmptyState/
Skeleton/Loading, Modal/ConfirmDialog/Drawer (focus kept inside, Escape closes, focus
returns), Segmented (radio group with arrow keys), Table/Pagination, Popover, Tooltip,
CopyField and a ToastProvider with `useToast()`. `index.ts` re-exports them, so imports
stay `from '../components/ui'`.

### 3. Shell

`components/shell/AppShell.tsx` replaces `Layout`: a sidebar (profile switcher, the
profile's pages grouped Monitor / Operate / Configure, open-escalation count) that becomes
a drawer under 1024 px, and a top bar with breadcrumbs, the system status from
`/api/v1/health` (re-checked every 30 s), the theme menu and the operator menu. Profile
pages are chosen in the sidebar instead of a tab row. Every screen is a lazily loaded
chunk (`App.tsx`).

### 4. Charts without a chart library

The overview's figures are a few breakdowns of one period, so `components/charts/` draws
them by hand in SVG/CSS: a stacked bar, a donut, a bar list and a reply-time ruler
(median, average, 95th percentile). Every value is also written as text beside its mark.
Agent hues follow the dataviz reference palette in a fixed order (validated for colour
vision deficiency); status keys use the status colours.

### 5. The turn trace

`lib/trace.ts` turns an assistant turn's stored `timings` and `results` into lanes on one
time axis, placed the way the orchestrator runs them (ADR-0005): understanding and the
sentiment check side by side, agent tasks from the point both finish, then the reply;
speech stages on calls; whatever `total` holds beyond that is its own lane, not hidden.
`components/trace/TurnTrace.tsx` shows it under every reply in the test console and in
conversation logs. The placement is derived from measured durations, not recorded start
times, and the panel says so.

### 6. Unsaved changes

The profile editor asks before the operator leaves with unsaved changes
(`lib/useUnsavedGuard.ts`): the browser's prompt on reload/close, and a confirm dialog for
links inside the dashboard. `BrowserRouter` has no navigation blocker, so links are caught
in the capture phase before the router sees the click.

## Consequences

- New runtime dependencies (MIT/OFL, maintained): `lucide-react` for icons (tree-shaken,
  only the icons used are bundled) and `@fontsource-variable/inter` for a self-hosted font
  (no request to a font CDN). Install with
  `npm install --save-exact lucide-react @fontsource-variable/inter`.
- Gaps found in the API, handled in the dashboard without backend changes:
  - Analytics returns totals for a period, not a daily series, so there are no trend
    lines; a `by_day` field would allow them.
  - List endpoints return no total count; paging is previous/next, asking one row more
    than a page to know whether there is a next one.
  - The profile list has no per-profile figures; each card makes one 7-day analytics call.
  - There is no call-back endpoint: "Call back" is a `tel:` link to the customer's number.
  - `/auth/me` has no business (tenant) name; the shell shows the operator and profile.
  - Documents have no processing status (ingestion is synchronous); the list shows the
    passage count.
