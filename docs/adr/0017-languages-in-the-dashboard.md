# ADR-0017: One text file per language, and layouts that mirror

- **Status:** Accepted
- **Date:** 2026-12-24
- **Requirements:** NFR02

## Context

The screens will be offered in Urdu and Hindi later. Urdu reads from right to left. Doing
the groundwork before the redesign is cheaper than changing every screen twice.

## Decisions

- **Words live in `frontend/src/i18n/en.ts`,** grouped by screen. `t('login.title')` reads
  them and TypeScript checks the key. Another language is a file with the same shape and a
  line in `index.ts`. No library: we need lookups, values and plurals, and the browser's
  `Intl` already does plurals, dates and numbers.
- **The language loads before the app** (`main.tsx`, then `start.tsx`), so words can be used
  anywhere, also in constants. Changing the language reloads the page.
- **Start and end, not left and right.** Classes are `ms-2`, `ps-3`, `text-start`,
  `inset-e-0`. A test fails on `ml-2`, `text-left` and the like. `<html dir>` then mirrors
  the page. The few exceptions are in `index.css`: icons that point along the line, sliding
  panels, and phone numbers, email addresses and code, which always read left to right.
- **No language menu yet.** English is the only choice, and a menu with one entry does
  nothing.

## Consequences

- The menus, both logins, search, status words and shared messages are moved. Other pages
  still hold their own words; each moves when it is rebuilt in the redesign.
- Error messages from the API are still English. They need codes the dashboard can word
  before a second language ships.
