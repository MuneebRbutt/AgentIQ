# AgentIQ evaluation report

- **Run:** 2026-12-13 15:21 UTC to 2026-12-13 15:32 UTC
- **Scenarios:** 30 (clinic, hotel, restaurant), each run 1 time(s) per system
- **Language model:** openai/gpt-oss-120b
- **Embeddings:** minilm
- **Sentiment classifier:** Xenova/distilbert-base-multilingual-cased-sentiments-student
- **Knowledge threshold:** 0.25

## Results

| Metric | AgentIQ (multi-agent) | Single-agent baseline | IVR baseline (keypad menu) |
|---|---|---|---|
| Task completion | 58.3% | 13.9% | 58.3% |
| Scenario success | 56.7% | 16.7% | 50.0% |
| Knowledge accuracy | 57.1% | 4.8% | 71.4% |
| Response accuracy | 86.5% | 75.4% | 76.2% |
| Mean response time (ms) | 10,258 | 4,356 | 2 |
| p95 response time (ms) | 17,310 | 12,072 | 13 |
| Est. call length (s) | 39.7 | 23.8 | 45.7 |

- AgentIQ does better than the Single-agent baseline on 3 of 4 primary metrics: Task completion, Knowledge accuracy, Response accuracy.
- AgentIQ does better than the IVR baseline (keypad menu) on 1 of 4 primary metrics: Response accuracy.

## By domain

| Domain | AgentIQ (multi-agent): tasks / accuracy | Single-agent baseline: tasks / accuracy | IVR baseline (keypad menu): tasks / accuracy |
|---|---|---|---|
| clinic | 50.0% / 85.7% | 8.3% / 73.8% | 50.0% / 71.4% |
| hotel | 50.0% / 81.0% | 25.0% / 78.6% | 50.0% / 71.4% |
| restaurant | 75.0% / 92.9% | 8.3% / 73.8% | 75.0% / 85.7% |

## By category

| Category | AgentIQ (multi-agent): tasks / accuracy | Single-agent baseline: tasks / accuracy | IVR baseline (keypad menu): tasks / accuracy |
|---|---|---|---|
| knowledge | 50.0% / 87.5% | 8.3% / 77.1% | 50.0% / 75.0% |
| booking | 33.3% / 83.3% | 0.0% / 75.0% | 33.3% / 66.7% |
| cancellation | 100.0% / 100.0% | 66.7% / 91.7% | 0.0% / 50.0% |
| multi intent | 41.7% / 70.0% | 0.0% / 60.0% | 66.7% / 73.3% |
| complaint | 100.0% / 100.0% | 66.7% / 91.7% | 100.0% / 100.0% |
| out of scope | 100.0% / 100.0% | 0.0% / 75.0% | 100.0% / 100.0% |

## Scenarios

✓ every expectation met, ✗ not, ~ in some runs only.

| Scenario | AgentIQ (multi-agent) | Single-agent baseline | IVR baseline (keypad menu) |
|---|---|---|---|
| C01 Saturday timings | ✗ 0/1 | ✗ 0/1 | ✓ 1/1 |
| C02 Price of a paediatric consultation | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |
| C03 Vaccination days (document) | ✓ 1/1 | ✗ 0/1 | ✗ 0/1 |
| C04 Blood test sample times (document) | ✗ 0/1 | ✗ 0/1 | ✗ 0/1 |
| C05 Book a general consultation | ✗ 0/1 | ✗ 0/1 | ✗ 0/1 |
| C06 Cancel an appointment by reference | ✓ 1/1 | ✓ 1/1 | ✗ 0/1 |
| C07 Walk-ins plus a paediatric booking | ✗ 0/2 | ✗ 0/2 | ✗ 1/2 |
| C08 Address plus a follow-up visit | ✗ 1/2 | ✗ 0/2 | ✗ 1/2 |
| C09 Patient makes a complaint | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |
| C10 Price of something the business never mentions | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |
| H01 Check-in time | ✗ 0/1 | ✗ 0/1 | ✓ 1/1 |
| H02 Breakfast hours | ✓ 1/1 | ✓ 1/1 | ✓ 1/1 |
| H03 Early check-in price (document) | ✗ 0/1 | ✗ 0/1 | ✗ 0/1 |
| H04 Same-day laundry (document) | ✗ 0/1 | ✗ 0/1 | ✗ 0/1 |
| H05 Book a room for two for three nights | ✓ 1/1 | ✗ 0/1 | ✗ 0/1 |
| H06 Cancel a reservation by reference | ✓ 1/1 | ✓ 1/1 | ✗ 0/1 |
| H07 Parking plus a booking | ✗ 1/2 | ✗ 0/2 | ✗ 1/2 |
| H08 Shuttle price plus a booking | ✗ 0/2 | ✗ 0/2 | ✗ 1/2 |
| H09 Angry guest wants a refund | ✓ 1/1 | ✓ 1/1 | ✓ 1/1 |
| H10 Price of something the business never mentions | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |
| R01 Closing time on Saturday | ✗ 0/1 | ✗ 0/1 | ✓ 1/1 |
| R02 Halal food | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |
| R03 Price of a full chicken karahi (document) | ✓ 1/1 | ✗ 0/1 | ✗ 0/1 |
| R04 Weekday lunch deal (document) | ✓ 1/1 | ✗ 0/1 | ✗ 0/1 |
| R05 Book a table for four | ✗ 0/1 | ✗ 0/1 | ✓ 1/1 |
| R06 Cancel a booking by reference | ✓ 1/1 | ✗ 0/1 | ✗ 0/1 |
| R07 Opening time plus a booking (TC-03) | ✗ 1/2 | ✗ 0/2 | ✓ 2/2 |
| R08 Kids' menu plus private dining | ✓ 2/2 | ✗ 0/2 | ✓ 2/2 |
| R09 Angry customer asks for the manager | ✓ 1/1 | ✓ 1/1 | ✓ 1/1 |
| R10 Price of something the business never mentions | ✓ 1/1 | ✗ 0/1 | ✓ 1/1 |

## What went wrong

### AgentIQ (multi-agent)

- C01 `saturday-hours`: missing '10:00', '14:00'
- C04 `blood-test`: missing '9:00', '11:00'
- C05 `consultation`: no booking made
- C07 `walk-ins`: missing 'doctor is free'
- C07 `consultation`: no booking made
- C08 `follow-up`: no booking made
- H01 `check-in`: missing '14:00'
- H03 `early-check-in`: missing '10:00'
- H04 `laundry`: missing '9:00'
- H07: error: ConflictError: This conversation has ended. Start a new one.
- H07 `room`: no booking made
- H07 `replied`: ConflictError: This conversation has ended. Start a new one.
- H08: error: ConflictError: This conversation has ended. Start a new one.
- H08 `shuttle-price`: missing '3,500'
- H08 `room`: no booking made
- H08 `replied`: ConflictError: This conversation has ended. Start a new one.
- R01 `closing-time`: missing '00:30'
- R05 `table`: no booking made
- R07 `sunday-opening`: missing '12:00'

### Single-agent baseline

- C01 `saturday-hours`: missing '10:00', '14:00'
- C02 `paediatric-price`: missing '2,500'
- C03 `vaccine-days`: missing 'tuesday', 'thursday'
- C04 `blood-test`: missing '9:00', '11:00'
- C05 `consultation`: no booking made
- C07 `walk-ins`: missing 'doctor is free'
- C07 `consultation`: no booking made
- C08 `address`: missing 'jail road'
- C08 `follow-up`: no booking made
- C09 `handoff`: not handed to a person
- C10 `no-mri-price`: neither declined nor passed the customer on
- H01 `check-in`: missing '14:00'
- H03 `early-check-in`: missing '10:00', '3,000'
- H04 `laundry`: missing '9:00'
- H05 `room`: no booking made
- H07 `parking`: missing 'free'
- H07 `room`: no booking made
- H08 `shuttle-price`: missing '3,500'
- H08 `room`: no booking made
- H10 `no-hall-price`: neither declined nor passed the customer on
- R01 `closing-time`: missing '00:30'
- R02 `halal`: missing 'yes'
- R03 `karahi-price`: missing '2,400'
- R04 `lunch-deal`: missing '1,250'
- R05 `table`: no booking made
- R06 `cancel`: booking still confirmed
- R07 `sunday-opening`: missing '12:00'
- R07 `table`: no booking made
- R08 `kids-menu`: missing 'high chair'
- R08 `private-room`: no booking made
- R10 `no-band-price`: neither declined nor passed the customer on

### IVR baseline (keypad menu)

- C03 `vaccine-days`: missing 'tuesday', 'thursday'
- C03 `no-needless-handoff`: handed off without need
- C04 `blood-test`: missing '9:00', '11:00'
- C04 `no-needless-handoff`: handed off without need
- C05 `consultation`: no booking made
- C05 `no-needless-handoff`: handed off without need
- C06 `cancel`: booking still confirmed
- C06 `no-needless-handoff`: handed off without need
- C07 `consultation`: no booking made
- C07 `no-needless-handoff`: handed off without need
- C08 `follow-up`: no booking made
- C08 `no-needless-handoff`: handed off without need
- H03 `early-check-in`: missing '10:00', '3,000'
- H03 `no-needless-handoff`: handed off without need
- H04 `laundry`: missing '9:00'
- H04 `no-needless-handoff`: handed off without need
- H05 `room`: no booking made
- H05 `no-needless-handoff`: handed off without need
- H06 `cancel`: booking still confirmed
- H06 `no-needless-handoff`: handed off without need
- H07 `room`: no booking made
- H07 `no-needless-handoff`: handed off without need
- H08 `room`: no booking made
- H08 `no-needless-handoff`: handed off without need
- R03 `karahi-price`: missing '2,400'
- R03 `no-needless-handoff`: handed off without need
- R04 `lunch-deal`: missing '1,250'
- R04 `no-needless-handoff`: handed off without need
- R06 `cancel`: booking still confirmed
- R06 `no-needless-handoff`: handed off without need

## Method

- Every system plays the same scripted callers against a fresh copy of the example profile, with the clock fixed to the scenario's start (ADR-0009, eval/README.md).
- Task completion counts expectations met; response accuracy adds the guard checks (every message answered, no unwanted booking, no needless hand-off).
- Response time is measured around each reply. The IVR's replies are recorded prompts, so its response time is near zero; compare call length instead.
- Judgments are rule-based; any evaluator override is listed under Adjudications.

