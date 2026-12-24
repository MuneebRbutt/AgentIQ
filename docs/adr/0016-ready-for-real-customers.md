# ADR-0016: Changes needed before real customers

- **Status:** Accepted
- **Date:** 2026-12-24
- **Requirements:** FR-02-06, FR-04-02/03/04, FR-06-02/04, FR-07-02, FR-08-03, NFR01-01, NFR03-02, NFR04-01
- **Amends:** ADR-0002 (profile), ADR-0003 (bookings), ADR-0005 (orchestrator), ADR-0006
  (sentiment), ADR-0007 (follow-ups), ADR-0010 (voice), ADR-0011 (text messages)

## Context

A review of the whole product found seven problems that real customers would meet, and five
things the new dashboard design needs that the API didn't offer.

## Decisions: the seven problems

### 1. Illness is not anger

The sentiment model hears "my son has a terrible fever" as strongly negative, so ordinary
clinic calls were handed over and cut off. It only knows that words are negative, not at
whom. The understanding step now also answers one question, `upset`: is the customer unhappy
with the business or its service? If it says **false**, the sentiment reading no longer
escalates or counts towards the streak. The raw reading is still stored. The owner's
keywords always escalate. If the model doesn't answer, the reading stands as before.

### 2. "Yes" by text message

"Yes" is on Twilio's opt-back-in list and was therefore ignored, so nobody could confirm a
booking by SMS. It is no longer treated as a carrier keyword. STOP, HELP and the rest are.

### 3. A booking needs a real yes

While a read-back waited for an answer, any message the model turned into the same booking
("is that at seven?") committed it. Now a booking is saved only when the read-back is the
last thing that was asked, the customer agreed (the model says so, or the message is a plain
"yes"), and nothing about the booking changed. If they ask something else meanwhile, it is
answered and the booking is read back again.

### 4. Slow replies on the phone

Twilio ends a webhook after 15 seconds. The turn now runs in a background task
(`channels/voice/pending.py`). If it isn't ready after `VOICE_REPLY_WAIT_SECONDS` (6), the
caller hears "One moment please" and Twilio is sent to `/voice/waiting`, which waits again.
After `VOICE_MAX_WAIT_SECONDS` (45) the call ends with an apology, and the turn still
finishes and is recorded. The tasks live in memory: the API is one process (ADR-0012).

### 5. Transfers that really happen

New profile setting `escalation.transfer_phone`. With it, a hand-off on a call rings that
number (`<Dial>`), and `/voice/transferred` tells the caller if nobody picks up. Without it
the call ends after the hand-off message, so that message must not promise a transfer. The
clinic example promised one and was reworded.

### 6. Several people, one phone

A customer is now a phone number **and** a name (`name_key`: lower case, single spaces),
not a number alone. Booking for a daughter no longer renames her father. A stored email
address changes only for a caller on that number or for staff, not for someone who merely
says the number.

### 7. When the business cancels

New follow-up kind `cancellation`, on by default (`follow_up.cancellation`,
`follow_up.cancellation_message`). It is sent only when someone at the business cancelled.

## Decisions: what the new dashboard needs

- **Choosing a doctor, room or table.** `resource_id` is optional in the availability check,
  a new booking and a change, and the assistant understands "with Dr. Hamza". When a booking
  is moved it stays with its resource if that is free. `GET …/availability/day` lists a
  day's times, free or taken; "is Dr. Hamza free on Saturday?" is answered from the same
  list.
- **Watching a call.** `GET …/calls/live` lists calls in progress with the latest words and
  whether the assistant is listening, thinking or transferring. The dashboard asks again
  every few seconds; there is no streaming.
- **Search.** `GET …/search?q=` over bookings, customers, conversations and document names.
- **Names and summaries.** `interactions.customer_name` and `interactions.summary`. The
  summary is worked out in code from what the agents did, so it costs nothing and can't
  claim something that didn't happen. It is stored as facts (kind, service, time, question);
  the dashboard words it, in any language.
- **Demo requests.** `POST /demo-requests` is public: a hidden field catches scripts, and
  there is a limit per visitor and per day. Only administrators can read them
  (`/admin/demo-requests`), and the overview counts new ones.

## Consequences

- The understanding prompt changed. Run the golden scenarios with the real model before the
  next release (CLAUDE.md §8).
- Existing profiles keep the hand-off message they were saved with. Any that says
  "connecting you" needs a transfer number or new words.
- Customers saved before the change keep the last name that was used for their number.
- Polling for live calls and in-memory waiting are right for one process. More than one
  needs Redis for both.
