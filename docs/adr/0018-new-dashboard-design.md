# ADR-0018: New design for the public pages, the owner dashboard and the admin console

- **Status:** Accepted
- **Date:** 2026-12-24
- **Requirements:** FR-01, FR-08-01…07, FR-08-02/03, FR-10-02, NFR02-01/02
- **Replaces:** ADR-0013 (the "Switchboard" look, the shell, the charts) and ADR-0014 (the
  landing page, the command palette, keyboard shortcuts, the overview)
- **Amends:** ADR-0003 (bookings by staff), ADR-0004 (what the Knowledge agent says about a
  service), ADR-0015 (admin console)

## Context

Owners of small businesses found the old dashboard hard to use: one long settings form, words
from the inside of the system ("escalation", "turn trace", "knowledge") and charts that did not
say what to do. The public pages explained how AgentIQ is built, not what it does for a
business.

## Decisions

### 1. Keep the engine, replace the pages

The typed API client, login, query hooks and tested helpers stayed. Every page was built again
and the old one deleted in the same commit. No old screen is left behind a flag.

### 2. The look

- White pages, near-black text, one blue. Any other colour says something: green, amber and red
  for states, one colour per agent, three for how a customer sounded. The tokens are in
  `src/index.css`, with a set of their own for dark mode.
- Four typefaces, each with one job: Bricolage Grotesque for headings, Plus Jakarta Sans for
  text, JetBrains Mono for times and codes, Instrument Serif for a customer's own words. They
  are served from our own files, never from a font service.
- Public pages may impress: a 3D scene of a call (Three.js, loaded only there) and cards that
  react to the pointer. Dashboard pages move only to explain something: which agent is
  working, how a mood changed, where a booking landed. Nothing moves while idle, and everything
  stands still when the system asks for less motion.

### 3. Pages named after what an owner does

| Area | Pages |
|---|---|
| Every day | Home, Conversations, Bookings, Follow-ups, Search |
| Assistant, in 12 short pages | Business details, Services, Opening hours, Who can be booked, Booking rules, Common questions, Documents, Greeting and style, Team alerts, Follow-up messages, Phone and email, Try it |
| Admin console | Overview, Businesses, a business (details, phone and email, people), Demo requests |

- Every setup page has a live preview beside the form: what a caller would hear, or whether a
  time could be booked. The form still saves the whole profile, and the server still checks it.
- Hand-offs have no page of their own. They are conversations that need a person: they are
  counted in the menu and one filter away.
- A conversation shows how the customer sounded, message by message, and how each reply was
  made: which agents worked, in what order and for how long. The times are the ones the server
  measured.
- "Try it" and the documents page are the test console (FR-08-02).
- Old addresses (`/settings`, `/knowledge`, `/console`, `/escalations`) lead to the new pages.

### 4. What went

The command palette, the "G then a key" shortcuts, the health light, the charts of the overview
and the animated counters. They served us, not owners. **Ctrl/Cmd+K** still opens search. The
packages `lenis`, `motion` and `@fontsource-variable/inter` went with them. Which outside services
are set up is shown in the admin overview, to the people who can change it.

### 5. What the API gained

- `customer_name` on escalations and follow-ups, `channel` on escalations, and
  `escalation_status` on conversations. `GET …/sessions?show=waiting|booked` is the filter.
- `POST …/knowledge/ask` also returns the text of the passages and which one the answer came
  from, so an owner sees the sentence in their own document. Stored conversations do not keep it.
- **Staff may book at any notice, but never in the past.** The minimum notice is a rule for
  callers; staff also book the person at the desk. A stay can be booked or changed during the
  whole arrival day, because guests arrive any time after check-in opens.
- A service is described to the agent in one sentence, "General consultation costs PKR 2,000 and
  takes 15 minutes", because without a language model single sentences are quoted.
- Admin: `GET /admin/templates/{domain}`, a first assistant when a business is created,
  `locked_until` for people, how many assistants of a business cannot be reached, and a new
  password for someone who forgot theirs. A new password unlocks the account and ends every
  open session.

### 6. New runtime dependencies

`three` (MIT) for the landing page, and three OFL fonts through `@fontsource`. The 3D code is a
chunk of its own that dashboard users never download. A browser without WebGL shows the page
without the scene.

## Consequences

- All words are in `src/i18n/en/`, one file per area (ADR-0017 planned a single file).
- Every page was checked in light and dark, at phone and desktop width, and mirrored for
  right-to-left languages. Text on a plain background was measured against WCAG AA in light
  and dark, on every page.
- Owners still cannot change their own password; an administrator can set a new one.
- There are no privacy and terms pages yet, so nothing links to them.
- The wording of service facts changed what the model reads. Run the golden scenarios before
  the next release (CLAUDE.md §8).
