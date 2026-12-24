# AgentIQ front end

The public pages, the owner dashboard and the admin console (React 19, TypeScript, Vite,
Tailwind). Setup and how to use it are in the [root README](../README.md); conventions in
[CLAUDE.md](../CLAUDE.md); the design in [ADR-0018](../docs/adr/0018-new-dashboard-design.md)
and [PRODUCT.md](PRODUCT.md).

```powershell
npm ci
npm run dev        # http://localhost:5173 (reads VITE_API_URL from the root .env)
npm run lint ; npm run typecheck ; npm test ; npm run build
npm run gen:api    # after the API changes: regenerate src/api/schema.d.ts
```

```
src/
├── App.tsx       every address and the page behind it; each page is its own chunk
├── index.css     design tokens (light and dark), fonts, motion, right-to-left exceptions
├── api/          typed client (client.ts, generated schema.d.ts), both logins, query hooks
├── components/
│   ├── ui/            buttons, fields, cards, dialogs, tables, messages (index.ts)
│   ├── shell/         the frame of both dashboards: menu, business switcher, search
│   ├── conversation/  mood cards, "How this reply was made", a live call, the hand-off
│   └── bookings/      day calendar, night grid, free times
├── i18n/en/      every word on screen, one file per area
├── lib/          plain helpers without React pages: dates, hours, setup pages, moods, errors
├── pages/
│   ├── public/        landing page (3D scene in scene3d.ts), demo request, both logins
│   ├── owner/         the daily pages; setup/ has the 12 pages of the assistant
│   └── admin/         the admin console
└── test/         a fake API, an example clinic and renderApp for page tests
```
