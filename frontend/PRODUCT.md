# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Owners and their staff** at clinics, hotels and restaurants. They are busy, often on a phone, and not technical. They log in to see who needs a call back, look at the day's bookings, and set up what the assistant knows. They never see Twilio, webhooks, mailboxes or API keys.
- **The AgentIQ team** uses the admin console to add businesses, connect their numbers and addresses, help people who are locked out, and answer demo requests.
- **Visitors** are owners deciding whether AgentIQ is for them. They want to know what it does for their business, see it work, and ask for a demo.

## Product Purpose
AgentIQ is an AI front desk. It answers calls, text messages and emails, books, changes and cancels, answers questions from the business's own information, and brings in a person when a customer is upset. Success: a customer gets what they called for without waiting, and an owner can set up and run it without help.

## Positioning
Not one chatbot prompt. An orchestrator splits the request, specialist agents work on the parts side by side, and the owner can see how every reply was made. Everything about a business is in its profile, so a new kind of business needs no new code.

## Capabilities and Constraints
- Stack: React 19, strict TypeScript, Vite, Tailwind v4, TanStack Query, React Router, a typed `openapi-fetch` client generated from `docs/api/openapi.json`. Three.js on the landing page only. `lucide-react` icons, self-hosted fonts. No component or chart library.
- One image serves the API and the built front end (ADR-0012). There is no public sign-up: the AgentIQ team adds businesses, and a login opens one business (ADR-0019).
- Three surfaces: `/` for visitors, `/app` for owners, `/admin` for the team (ADR-0015).
- Words are plain: "Needs you", not "escalation"; "Documents", not "knowledge base". All words are in `src/i18n/en/`, ready for Urdu and Hindi; layouts mirror for right-to-left languages (ADR-0017).

## Brand Commitments
Name "AgentIQ". White pages, near-black text, one blue. Other colours only where they say something: states, the agents, how a customer sounded. Bricolage Grotesque for headings, Plus Jakarta Sans for text, JetBrains Mono for times and codes, Instrument Serif italic for a customer's own words. Light and dark are both designed (ADR-0018).

## Evidence on Hand
- Example businesses: hotel, restaurant, clinic (`backend/app/profiles/examples`).
- There are no published figures, testimonials, customers or prices. Do not invent them.

## Product Principles
1. Say what needs doing first.
2. Show how a reply was made; that is why an owner can trust it.
3. Every number on screen is real data, with its meaning written beside it.
4. Motion explains something or it is not there. The public pages may impress; the dashboards inform.
5. No button that does nothing.

## Accessibility & Inclusion
WCAG AA contrast in light and dark, everything reachable by keyboard with a visible focus, main controls at least 44 px high, reduced motion respected, state never shown by colour alone, short everyday words.
