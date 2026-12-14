# Tournament management architecture

## Goal

Raise Up treats a tournament as one domain object instead of independent timer,
registration, and payout pages. The first implementation step defines the
domain contracts and pure rules; existing screens continue to work unchanged
until later migration steps.

## Two separate concepts

### Tournament template

A reusable template stores only setup rules:

- buy-in and starting stack;
- rebuy rules, including the last eligible level and per-player limit;
- add-on price, chips, and the selected level after which a break is offered;
- late-registration cutoff;
- blind structure and its generator settings;
- payout profile and payout percentages.

A template contains no registered participants and no running timer.

### Tournament session

A session is one concrete tournament. It contains a snapshot of the setup,
registered participants, the timer state, lifecycle timestamps, and an event
history. The snapshot is intentionally independent from the source template:
editing a template later must not change a tournament that is already running.

The lifecycle is `draft`, `running`, or `completed`. A paused timer is a
timer state, not a separate tournament lifecycle status.

## Participant entry ledger

Every buy-in, rebuy, and add-on is represented by a separate entry containing
the amount paid, chips granted, level number, and timestamp. The prize pool is
calculated from the ledger, including entries from eliminated participants.
This avoids recalculating historical contributions from editable prices.

Participant rebuy counts and add-on usage are derived from that ledger. A
participant can have only one add-on; rebuy limits are evaluated against the
number of rebuy entries.

## Level cutoffs

- A rebuy and late-registration cutoff includes the break immediately after
  the configured last level. Both close when the next game level starts.
- An add-on is offered only during the break immediately after its configured
  level.
- A custom blind structure remains authoritative; availability is determined
  from its actual rows rather than assuming a fixed level duration.

## Migration approach

1. Introduce and test the shared domain model without changing existing pages.
2. Add a persisted tournament draft and a setup flow using the existing
   registration, blind-structure, and payout components.
3. Start a session by taking a settings snapshot and moving the roster into the
   session's participant ledger.
4. Move timer operations into the session while preserving the current timer
   until parity is verified.
5. Add session JSON export/import and reusable template management.
6. Retire the separate registration workflow only after the new flow passes
   regression tests.

Existing blind-structure JSON remains a focused format. Full tournament
templates and sessions will use separate versioned JSON formats.


## Tournament setup and live screens

The tournament manager uses three routes:

- `/tournaments` lists drafts, running/completed sessions, and reusable templates.
- `/tournaments/new` creates or resumes a draft through five stages: players and
  buy-in, blind structure, rebuy/add-on/late-registration rules, payouts, and
  final validation/start.
- `/tournaments/[id]` displays the live session, timer, player roster,
  additional purchases, eliminations, and payout summary.

The wizard writes changes to the draft as they are made. It reuses built-in
blind presets and includes a manual structure editor with JSON import/export.
The classic timer no longer exposes the manual grid editor.
Launching a tournament changes that same session from `draft` to `running`;
it does not copy the roster into a second registration store.

The live screen derives late-registration, rebuy, and add-on availability from
the configured level and actual break rows. Prize-pool amounts are calculated
from each participant's entry ledger, so subsequent rebuys and add-ons update
the pool without changing historical prices.
