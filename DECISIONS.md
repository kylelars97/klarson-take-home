# Decisions

The brief left several product questions open. I optimized for one complete report-to-clearance loop
and chose the defaults below when the brief was silent.

## Product decisions

### What grounds an aircraft?

- Any unresolved high-severity issue grounds it: `Reported`, `Scheduled`, or `In progress`.
- `Resolved` and `Cancelled` do not ground it; medium and low severity never do.
- In-progress work with no high issue shows `Maintenance`, not `Cleared to fly`.
- Status is derived from issue state; there is no manual clearance override.

### What is the issue workflow?

- `Reported` → `Scheduled` → `In progress` → `Resolved`.
- Starting requires a schedule and creates a draft service record.
- Resolving requires and finalizes that draft record in the same transaction.
- A scheduled issue can return to triage, clearing its schedule.
- A service manager can cancel an unresolved issue with a required reason; cancellation is terminal.
- A resolved issue can be reopened, keeping assignments and prior records but requiring a new
  schedule.
- Every workflow change is audited.

### Does every issue need a schedule?

- Yes. Work cannot start without one.
- Each issue has one window; the end must be after the start. Past and overlapping windows are
  allowed.
- Manual scheduling was deliberate: the brief requires scheduled repairs, not an automated scheduler
  or conflict optimizer.
- A mechanic can start only a scheduled issue assigned to them; a manager can start scheduled work.

### Who can do what?

| Action                           | Pilot | Mechanic                      | Service manager  |
| -------------------------------- | ----- | ----------------------------- | ---------------- |
| Read operational data            | Yes   | Yes                           | Yes              |
| Report an issue                  | Yes   | Yes                           | Yes              |
| Edit an open issue               | No    | Component only, when assigned | Yes              |
| Schedule, assign, cancel, reopen | No    | No                            | Yes              |
| Start a repair                   | No    | Assigned issues only          | Scheduled issues |
| Edit a draft service record      | No    | Assigned issues only          | Yes              |
| Resolve an in-progress repair    | No    | Any active mechanic           | Yes              |
| Administer aircraft and people   | No    | No                            | Yes              |

Pilots report issues from use, mechanics surface issues during other maintenance, and service
managers keep the process moving. Only active people may write; only active mechanics may be
assigned. People administration is manager-only in the UI.

### What can change after an issue is reported?

- Managers can edit details and severity on open issues; assigned mechanics can edit only the
  component.
- Resolved, cancelled, and finalized records are immutable.
- New work requires reopening a resolved issue, which starts a new repair cycle.
- Cancellation requires a reason. Reopening clears the schedule but keeps assignments and history.

### What happens when a mechanic becomes inactive?

- Service managers assign active mechanics; an issue may have several.
- Deactivation or a role change removes that person from unresolved assignments and records the
  change.
- Completed history remains unchanged. John cannot be deactivated in the demo.

### How are aircraft and people managed?

- No hard deletion. Aircraft can be retired and reactivated; people are deactivated.
- Aircraft store a unique, normalized tail number, type, make, model, year, and lifecycle.
- Retirement is allowed with open issues. They remain on the aircraft record and are available if it
  is reactivated, so prior problems are visible before returning it to service. Retired aircraft
  cannot receive new reports.
- Aircraft tail-number and lifecycle changes are recorded for audit and service-history purposes.

### What is recorded for a completed repair?

- Starting work creates one draft service record for the cycle.
- Resolution requires a work summary and finalizes the record with the completer and timestamp.
- Replaced parts are optional because not every repair replaces one; supplied parts require all four
  identifying fields.
- Finalized records remain unchanged as auditable repair history. Reopening starts a new cycle.

### Is authentication included?

- We added a demo user and seed data for convenience. This is not production authentication.

### How much history is kept?

- Issues and aircraft have append-only event histories with actor, UTC timestamp, type, and payload.
- Runtime users cannot update or delete events; finalized service records and parts are immutable.
- This provides trackable records of why an aircraft was grounded and what work was completed.

## Implementation decisions

- The backend follows endpoint → service → repository. Endpoints handle HTTP, services own workflow
  and authorization, and repositories own persistence.
- Dependencies use tsyringe, with repository interfaces separated from Drizzle implementations.
- This structure favors clarity and avoids premature optimization. It would need revisiting for much
  larger volumes or higher concurrency.
- Compose uses two containers: PostgreSQL and the app. The app uses `denoland/deno:alpine` and
  builds the React client inside the image, so Docker-only startup needs no host Deno or Node.
- Alpine reduces image size and potential vulnerabilities. It can be adapted to a CIS- or
  STIG-hardened base if required.
- Development docs use npm/npx to install Deno. The demo needs no external services.

## Scope

### What I built

- The core report-to-repair lifecycle: report, triage, schedule, assign, repair, resolve, cancel,
  reopen.
- Derived flight status and append-only issue and aircraft history.
- Fleet, issue, aircraft, calendar, people, and profile views with server-side authorization.

### What I deliberately left out

- Real authentication and SSO: the demo identity keeps setup self-contained.
- Automated scheduling, conflict detection, and notifications: manual scheduling was enough to prove
  the core workflow first.
- Attachments, inventory, multi-tenant support, and exports: useful extensions, but outside the core
  loop.

### What I would do next

- Add real authentication and directory roles.
- Add automated scheduling capability, conflict warnings, notifications, and real-time updates.
- Add attachments, parts inventory, parts tracking, reporting, and browser-level end-to-end and
  accessibility tests.
