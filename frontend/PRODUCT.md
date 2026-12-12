# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Operators** (business owners and their staff at clinics, hotels and restaurants) log in to the dashboard to set up a business profile, upload knowledge documents, try the assistant in a test console, and act on what the assistant could not finish: escalations waiting for a call-back, bookings, follow-ups. They are not technical and should never have to touch Twilio or LLM keys.
- **FYP evaluators** at the demo and defence are the primary audience of the public landing page: they need to understand the multi-agent idea, see that it really works, and know who built it.

## Product Purpose
AgentIQ is a multi-agent AI calling agent for customer support in small and medium businesses. An orchestrator splits each customer request into subtasks and hands them to specialist agents (Booking, Knowledge/RAG, Sentiment & Complaint, Follow-Up). Customers reach it by phone call, SMS, email or the dashboard's text console. Success for the FYP: a live demo that works, a dashboard a new operator can use unaided, and an evaluation against single-agent and IVR baselines.

## Positioning
Not one chatbot prompt: an orchestrator that plans, runs specialist agents side by side and shows every step it took (the turn trace, with measured timings per agent), configured per business through a profile instead of code.

## Operating Context
Final Year Project, BS Software Engineering, COMSATS University Islamabad, Lahore Campus. Team: Abdul Haseeb, Daoud Haroon, Muneeb Ahmed. Shown live at the FYP demo/defence on a laptop and projector; evaluators may ask about any file. The API serves the built dashboard from one image (Render deployment).

## Capabilities and Constraints
- Stack: React 19, strict TypeScript, Vite, Tailwind v4, TanStack Query, React Router, typed `openapi-fetch` client generated from `docs/api/openapi.json`. No component or chart library; `lucide-react` icons and self-hosted Inter.
- The backend and API contract do not change for frontend work. Analytics returns period totals, not daily series; list endpoints return no totals; there is no public sign-up (operators are created with the CLI).
- Routing: `/` shows the landing page to visitors and the business-profiles list to logged-in operators.
- Terminology: business profile, operator, escalation, follow-up, test console, turn trace, specialist agents.

## Brand Commitments
Name "AgentIQ". Existing dashboard identity "Switchboard" (ADR-0013): calm neutral surfaces, signal teal as the single brand colour, status colours only for state, Inter with tabular figures, designed light and dark themes. The dashboard keeps this identity; the work levels it up rather than replacing it.

## Evidence on Hand
- Architecture, ADRs and diagrams in the repo (`docs/adr`, `docs/diagrams`).
- Example profiles: hotel, restaurant, clinic (`backend/app/profiles/examples`).
- Evaluation harness compares AgentIQ with single-agent and IVR baselines; no final published numbers are recorded in the frontend. Do not invent metrics, testimonials, customers or pricing.

## Product Principles
1. Show the agents working; the trace is the proof.
2. Owners act, they do not configure plumbing.
3. Every number on screen is real data from the API, written as text beside its mark.
4. Nothing breaks the demo: loading, empty and error states everywhere.

## Accessibility & Inclusion
Keyboard reachable, visible focus, reduced-motion respected, status never by colour alone (existing ADR-0013 commitments).
