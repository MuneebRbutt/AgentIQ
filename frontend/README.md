# AgentIQ frontend

Operator dashboard (React 19 + TypeScript + Vite + Tailwind). Setup and how to use it are in
the [root README](../README.md); conventions in [CLAUDE.md](../CLAUDE.md),
[ADR-0008](../docs/adr/0008-operator-dashboard.md) and the design system in
[ADR-0013](../docs/adr/0013-dashboard-design-system.md).

```powershell
npm ci
npm run dev        # http://localhost:5173 (reads VITE_API_URL from the root .env)
npm run lint ; npm run typecheck ; npm test ; npm run build
npm run gen:api    # after the API changes: regenerate src/api/schema.d.ts
```

```
src/
├── api/          typed client (client.ts, generated schema.d.ts), login state (auth*.ts*),
│                 query hooks for profiles and health
├── components/
│   ├── ui/       design system: buttons, fields, cards, dialogs, toasts, tables... (index.ts)
│   ├── shell/    app frame: sidebar, top bar, system status, theme and operator menus
│   ├── charts/   hand-built SVG charts for the overview
│   ├── trace/    the turn trace (which agents ran, what they did, how long each step took)
│   └── editor/   the profile form
├── lib/          plain helpers: paths, validation messages, formatting, status colours,
│                 theme, the trace model, the unsaved-changes guard
├── pages/        one file per screen; profile/ holds the pages of one profile
└── test/         Vitest setup, a fake API (fakeApi.ts) and renderApp for page tests
```
