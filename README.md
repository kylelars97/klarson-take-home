# Aircraft Maintenance Platform

A demo operations app for reporting, triaging, scheduling, repairing, and auditing aircraft
maintenance issues. Any unresolved high-severity issue grounds its aircraft.

Built with [Oh My Pi](https://omp.sh/) as the harness with Kimi K3.1 Pro (for repo set up and
planning) and Deepseek v4.1 Flash v1017 (for implementation) as the models served by Ollama.

## Quick start

### Option A: Docker only (no Deno)

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) for macOS or Windows.
   On Linux, install Docker Engine with the Compose v2 plugin. Host Deno and Node are not required:
   the server and React client are compiled inside the Docker build.
2. From the repository root, run:

   ```sh
   docker compose --file src/infra/compose.yaml up --build
   ```

3. Open <http://localhost:8000>. The first run builds the image, applies migrations, seeds demo
   data, and starts the app.
4. Press `Ctrl+C` to stop. To discard the database and reset the demo:

   ```sh
   docker compose --file src/infra/compose.yaml down --volumes --remove-orphans
   ```

### Option B: Deno

Deno is required for local checks, tests, and the shorter project commands. Install it through npm,
which provides the same binaries across macOS, Linux, and Windows.

1. Install Docker and [Node.js](https://nodejs.org/) (npm is included).
2. Install Deno globally:

   ```sh
   npm install -g deno
   ```

   Alternatively, run Deno without a global install with `npx -y deno@latest task eph`.

3. Open a new terminal and verify:

   ```sh
   deno --version
   ```

4. From the repository root:

   ```sh
   deno task eph
   ```

   Open <http://localhost:8000>. Press `Ctrl+C` to stop, or run `deno task eph:down` to stop and
   discard the database.

`deno task` is Deno's project-task runner. It reads `deno.jsonc`; after Deno is installed, no
additional npm package install is needed to start the app.

## Demo account

The current user is **John Smith**. His directory role is mechanic, and he starts with the acting
role **service manager**. Switch acting roles on the Profile screen.

- **Pilot:** report and view operational data.
- **Mechanic:** work assigned repairs and drafts.
- **Service manager:** triage, schedule, assign, resolve, and administer aircraft and people.

This role switcher is a demo identity mechanism, not authentication.

## Try the core workflow

The seed contains 12 aircraft, 22 issues, and 7 people, so lists and pagination have useful data.
John starts with the **service manager** acting role.

1. Open **Dashboard** and note the cleared, grounded, and maintenance counts.
2. Open **Issues**, select **Report issue**, and report a high-severity issue against an active
   aircraft. The issue starts as `Reported` and the aircraft becomes grounded.
3. Open the new issue. Set a repair window in **Repair schedule**, assign John to the repair, then
   use **Start repair**. As the service manager, you can start scheduled work directly.
4. Edit the draft **Service record**, add an optional replaced part, and select **Resolve issue**. A
   work summary is required before resolution. The issue becomes `Resolved`; if no other work
   remains, the aircraft returns to `Cleared to fly`.
5. Use **Profile** to switch to the mechanic role and confirm that navigation and actions change. As
   a mechanic, only assigned issues can be started and edited.

Also try cancelling an unresolved issue with a reason, reopening a resolved issue for a new repair
cycle, or retiring an aircraft. Retirement is blocked while unresolved issues remain.

## Development commands

Run these from the repository root with Deno installed:

```sh
deno task check        # type-check, format check, lint
deno task test         # tests with debug logging
deno task test:quiet   # tests with diagnostics suppressed
deno task db:generate  # generate a migration from the Drizzle schema
deno task migrate      # apply migrations and runtime grants
deno task db:seed      # insert idempotent demo data
deno task client:build # build the React client into dist/client
deno task start        # run the built app on PORT (default 8000)
```

Run `deno install` once before a local client build. The Docker image performs this automatically.
Never edit files under `src/db/migrations/`; change the schema and generate a migration.

## Tests

Tests use a real PostgreSQL database with migrations, grants, and seed data applied. With the clean
Compose stack running, set the connection strings and run:

```sh
export DATABASE_URL=postgres://maintenance_app:maintenance_app_demo@localhost:5432/aircraft_maintenance
export MIGRATION_DATABASE_URL=postgres://maintenance_admin:maintenance_admin_demo@localhost:5432/aircraft_maintenance
deno task test:quiet
```

Tests mutate the demo database. Reset afterward with `deno task eph:down` or the Docker Compose
`down --volumes` command above.

## Architecture

```text
src/client/     React route slices, shared UI, API client
src/server/     Hono endpoints -> services -> repositories
src/db/         Drizzle schema, generated migrations, seed, grants
src/models/     Shared domain and API contracts
src/infra/      Dockerfile and Compose
tests/          Unit, PostgreSQL integration, and HTTP acceptance tests
```

Requests resolve John in a read-only transaction, set a transaction-local actor ID, and switch to
the acting role with `SET LOCAL ROLE`. PostgreSQL RLS policies target those roles; services enforce
workflow rules above the database.

## Demo credentials

Compose uses local-only credentials:

- Database owner: `maintenance_admin` / `maintenance_admin_demo`
- Runtime role: `maintenance_app` / `maintenance_app_demo`

Do not reuse these outside the ephemeral demo.
