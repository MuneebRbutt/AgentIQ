---
version: 1
slug: "src-pages-landingpage-tsx"
primary_target: "src/pages/LandingPage.tsx"
related_targets: []
---

# Surface: Landing page (`/` for visitors)

- **Mode:** Persuade
- **Audience:** FYP evaluators at the demo and defence (projector and laptop); secondarily operators arriving to log in.
- **Job:** Understand the multi-agent mechanism in one viewport, believe it is real, then log in to the dashboard or keep reading.
- **Proof on hand:** none supplied. Use one clearly labelled synthetic sample call (Grand Lahore Hotel example profile) and the real architecture/evaluation method from the ADRs. No numbers, testimonials, deployment links or pricing.
- **Constraints:** Switchboard world (ADR-0013) fixed: tokens, Inter, teal brand, status colours for state only. Logged-in operators at `/` still get the profiles list.

## Direction contract

THESIS: The page is one customer call, read turn by turn, with the orchestrator's working written in the margin. It refuses the category default of an AI-product hero with a screenshot and three feature cards: the call itself is the explanation.

OWN-WORLD: Switchboard. A deep switchboard-teal stage (#0a1f1c ground, faint 32px patch grid, the login page's material) carries the call; transcript bubbles in neutral surface for the caller and brand teal for AgentIQ; margin annotations as thin-ruled note cards with agent hue dots (series 1-4 in fixed order), measured-looking timing bars in mono. Reading sections below return to canvas tokens and follow the theme.

STORY: The evaluator reads the caller's first message, sees the orchestrator split it into two parallel agent tasks, watches booking, knowledge, follow-up and sentiment act across three turns, ending in an escalation that lands on the operator dashboard. Then architecture, channels, operator side, evaluation method, team. They click Log in or Play the call.

FIRST VIEWPORT: Full-bleed teal stage. Top: nav (logo, The call, How it works, Evaluation, Team, theme, Log in). Left third: headline "One call. Four agents. Every step on the record." at ~56px, one line of subcopy, primary "Open the dashboard" and secondary "Play the call". Right two thirds: the call card already showing turn 1 with its margin annotation lit, and a call timer.

FORM: Annotated transcript; position 7 of the grounded list (dealt lead); seed:96ae66a815538c50

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

Approved addition: a sticky "switchboard" panel in the left column (agents lit per step, call timer, dashboard events); on mobile it follows the call.

Signature interaction: Play the call auto-advances turns with typing and lights each annotation and its trace lanes in sync; scrolling reveals the same steps for readers who do not press play.
