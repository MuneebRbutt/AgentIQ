# ADR-0019: One login opens one business

- **Status:** Accepted
- **Date:** 2026-12-24
- **Requirements:** FR-01, FR-08-04, FR-10-08, NFR02, NFR03-02
- **Amends:** ADR-0002 (who creates a profile), ADR-0009 (evaluation accounts), ADR-0012 (the
  demo), ADR-0015 (adding a business), ADR-0018 (pages)

## Context

An account (tenant) could hold any number of business profiles. An owner who logged in saw a
list of businesses, a switcher in the menu and an "Add a business" button. The demo put a
hotel, a restaurant and a clinic in one account, so one owner appeared to run all three.

That is not how the product is used. A clinic's owner runs one clinic and expects to land in it.
A list also suggests that one business can look into another.

## Decisions

### 1. One account is one business

- A tenant has one business profile. Logging in opens it at once. There is no list, no
  switcher and no way to add a business in the owner dashboard.
- The staff of a business have their own logins, all to the same business.
- `ProfileService.add` refuses a second profile with 409. It locks the tenant's row first, so two
  requests at the same moment cannot both succeed.
- The account is named after the business. Renaming the business in *Business details* renames
  the account, so the admin console and the owner always see the same name.

### 2. Only the AgentIQ team adds a business

- `POST /admin/businesses` takes the owner's login and the profile, and saves the account, the
  profile and the login together or not at all.
- Operators can no longer create or delete a profile: `POST /profiles` and
  `DELETE /profiles/{id}` are gone. The other profile routes are unchanged.
- The command line follows the same rule. `create-operator` only adds a person to an existing
  business (`--tenant-id`), and `seed-profiles` is gone.

### 3. The demo is three accounts

`setup-demo` and `DEMO_OPERATOR_EMAIL` create the hotel, the restaurant and the clinic as three
accounts with the same password. `demo@x.dev` becomes `demo+hotel@x.dev`,
`demo+restaurant@x.dev` and `demo+clinic@x.dev`. `DEMO_BUSINESS_NAME` is gone. An evaluation run
also makes a new throwaway account for every copy of an example.

### 4. `profile_id` stays in the addresses and the schema

Conversations, bookings, documents and phone numbers still belong to a profile, and the API still
takes `/profiles/{id}/…`. Removing it would change every table and route and gain nothing.

There is no unique constraint on `business_profiles.tenant_id`. A database made before this
decision may hold several profiles in one account, and the migration would fail on it. In such
an account the owner lands in the first business by name. The team should move the others
to accounts of their own.

## Consequences

- An owner with two branches needs two accounts and two logins for now. If customers ask for it,
  a group above accounts can be added without touching what is inside one.
- Nobody can remove a business yet. Deactivating its people stops them logging in, but its data
  and its phone number stay until the number is removed on *Phone and email*.
- For the usability study, a business is added for each participant before the session.
