# ADR-0015: Landing page, operator dashboard and admin console as three separate surfaces

- **Status:** Accepted; adding a business is amended by ADR-0019 (one login, one business)
- **Date:** 2026-12-20
- **Requirements:** FR-01, FR-02, FR-08, NFR03; supersedes ADR-0014 §1 (where `/` lived)

## Context

Business owners (clinics, hotels, restaurants) should get the simplest possible dashboard.
They should never see Twilio, webhooks, mailboxes or API keys. Until now the operator
dashboard also connected phone numbers and email addresses and showed the Twilio webhook
URLs, and the only way to onboard a business was the command line.

## Decisions

### 1. Three surfaces, three URL spaces

| Surface | URL | Who | Login |
|---|---|---|---|
| Landing page | `/` | Visitors | none |
| Operator dashboard | `/app/…` | Business owners and their staff | `/login`, `POST /api/v1/auth/login` |
| Admin console | `/admin/…` | The AgentIQ team | `/admin/login`, `POST /api/v1/admin/auth/login` |

`/` always shows the landing page, logged in or not. Old dashboard links (`/profiles/…`)
redirect to `/app/profiles/…`.

### 2. Administrators are not operators

Administrators live in their own tables (`platform_admins`, `admin_sessions`) and belong to
no tenant. Their tokens carry the audience `agentiq-admin`; operator tokens carry
`agentiq-dashboard`. Each API rejects the other's tokens, so an operator can never reach an
admin route by changing a column or reusing a token. Administrators are created only from
the command line (`python -m app.cli create-admin`) or, on a deployment, once from
`DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD`. There is still no public sign-up.

The frontend keeps the two logins apart as well: separate API clients and token keys
(`agentiq.token`, `agentiq.admin-token`), and the admin login is only checked under `/admin`.

### 3. Who does what

| Task | Operator dashboard | Admin console |
|---|---|---|
| Business profile, knowledge, test console | ✓ | |
| Conversations, escalations, bookings, follow-ups | ✓ | |
| See which number and address reach a profile | ✓ (read-only, `GET /profiles/{id}/channels`) | ✓ |
| Assign or remove phone numbers and email addresses | | ✓ (`/admin/profiles/{id}/phone-numbers`, `/email-addresses`) |
| Twilio webhook URLs, signature check, mailbox status | | ✓ |
| Onboard a business and its owner, add staff | | ✓ (`/admin/businesses`) |
| Deactivate, reactivate or unlock an operator | | ✓ (`/admin/operators/{id}`) |
| Platform counts and shared-service status (LLM, Twilio, STT, TTS, email) | | ✓ (`/admin/overview`; never shows key values) |

### 4. The admin console reads across tenants on purpose

`app/admin/service.py` is the one place that queries without `scoped()`. Every operator
route keeps scoping by the tenant from its session (NFR03-02).

## Consequences

- Owners lose the ability to add numbers themselves; the team assigns them during onboarding.
- Temporary passwords are passed to owners by the team; email invitations and
  self-service password reset are future work.
- The visual redesign of all three surfaces is a separate step, to follow the agreed design.
