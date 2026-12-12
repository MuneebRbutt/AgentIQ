# ADR-0014: Landing page and dashboard interactions

- **Status:** Accepted
- **Date:** 2026-12-13
- **Requirements:** FR-08, NFR02-01/02; extends ADR-0013 (the Switchboard look is unchanged)

## Context

For the demo and defence, evaluators need a front door that explains the multi-agent idea
before anyone logs in, and the dashboard should feel quicker to move around in. The
backend and API contract stay as they are.

## Decisions

### 1. `/` is the landing page for visitors

`AppShell` shows `pages/LandingPage.tsx` (its own lazily loaded chunk) when nobody is
logged in and the path is `/`. Logged-in operators still get the business-profiles list at
`/`; every other dashboard URL still sends a logged-out visitor to `/login`; a session that
just ended still goes to `/login` with its notice. The login page's logo links back to `/`.

### 2. The landing page is one annotated call

`pages/landing/CallStage.tsx` plays a synthetic call with the Grand Lahore Hotel example
profile (`pages/landing/callScript.ts`): two requests in one message, a booking with an
SMS follow-up, then a complaint that escalates. Each turn has a margin note saying what
the orchestrator and agents did, following ADR-0005/0006/0007 (sentiment beside
understanding, parallel agent tasks, escalation wins over everything, follow-ups outside
the turn). Scrolling reveals the steps; **Play the call** walks through them with typing.
A sticky "switchboard" lights the agents involved in the current step and lists what the
operator will find on the dashboard. The call is labelled *sample call · synthetic data*
and its timing bars *illustrative*: the page shows no measured figures, testimonials or
deployment claims.

Below the call: the turn graph (`Pipeline.tsx`, choose a stage to read what it does, what
it is built with and its ADR), the operator side, the evaluation method (systems,
metrics, scenario mix; results come from `python -m app.cli evaluate`) and the team.

### 3. Keyboard and palette

- **Ctrl/Cmd+K** opens a command palette (`components/shell/CommandPalette.tsx`): the
  current profile's pages, other profiles, new profile, theme, shortcuts, log out.
- **G then a key** jumps to a page of the current profile (O overview, C conversations,
  E escalations, B bookings, F follow-ups, T test console, S settings, K knowledge,
  H channels; G P all profiles). **?** lists them. Shortcuts pause while typing and while a
  dialog is open (`lib/useShortcuts.ts`). One table, `lib/profilePages.ts`, drives the
  palette, the shortcuts list and the key handling.

### 4. A livelier overview

The overview greets the operator, re-asks for its figures every minute (`live` flag on
`useAnalyticsQuery`) with a "Live · updated" note and a refresh button, offers three quick
actions, and its KPI tiles count up (`lib/useCountUp.ts`, instant under reduced motion)
and link to the page behind each figure. The profiles page gets a last-7-days strip
across all profiles from the same cached requests the cards make. Pages fade in on
navigation (`animate-page-in`).

## Consequences

- No new dependencies.
- Tests: the login tests start at `/login`; new tests cover the landing gate, the palette
  and the shortcuts.
