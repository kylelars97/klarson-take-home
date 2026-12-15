# AGENTS.md

## Scope

These rules apply to the entire repository. Optimize for correct, readable, maintainable code. Do
not introduce application code before the design has been planned and agreed.

## Commands

Run commands from the repository root. The configured workflows expect the directory structure below
to exist.

| Command                 | Purpose                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ |
| `deno task check`       | Recursively type-check `src/` and `tests/`, check formatting, then lint.                                     |
| `deno task test`        | Start an isolated PostgreSQL database, apply migrations and seed data, and run all tests with debug logging. |
| `deno task test::quiet` | Run the same tests with Deno diagnostics and application logging suppressed.                                 |
| `deno task db:generate` | Generate Drizzle migrations from the declarative schema.                                                     |
| `deno task migrate`     | Apply generated Drizzle migrations using `src/db/drizzle.config.ts`.                                         |
| `deno task eph`         | Build and start the ephemeral PostgreSQL and application containers.                                         |
| `deno task eph:down`    | Stop the ephemeral environment and remove its volumes.                                                       |

The test logging bootstrap must honor `LOG_LEVEL=DEBUG` and `LOG_LEVEL=OFF`. `OFF` means disabling
log handlers; Deno's `--quiet` flag alone does not suppress application loggers. Do not weaken type
checking, formatting, lint rules, or test sanitizers to make a command pass.

## Repository layout

```text
src/
  client/
    components/          # Shared React components (PascalCase .tsx files)
    hooks/               # Shared React hooks
    libs/                # Client-only shared utilities
    routes/
      dashboard/         # Example route slice
        -components/     # Route-private PascalCase components
        -hooks/          # Route-private hooks
        DashboardPage.tsx
    main.tsx             # Client composition root/entrypoint
  models/                # Shared domain and API contracts, grouped by concept
  server/
    endpoints/           # Hono routes, request validation, HTTP responses
      libs/              # Router, middleware, and error-response helpers
    services/            # Use cases and business rules
      libs/              # Shared service rules and validation
    repositories/        # Repository contracts
      drizzle/           # Drizzle repository implementations
    libs/                # Server-only shared utilities
    container.ts         # tsyringe registrations
    main.ts              # Server composition root/entrypoint
  db/
    schema/              # Declarative *.sql.ts Drizzle definitions
    migrations/          # Generated SQL, snapshots, and journal; never edit
    drizzle.config.ts
  infra/
    compose.yaml         # PostgreSQL and application services
    Dockerfile           # Application image, including built client assets
tests/
  unit/
  integration/
  acceptance/
```

Keep related code close to its feature. A shared directory is not a miscellaneous dumping ground:
move code into `src/models` only when contracts are consumed across layers, and into a layer's
`libs` directory only when multiple route slices in that layer consume it. Do not create client
imports from server code or server imports from client code.

## TypeScript and general design

- Follow TypeScript best practices. Never use explicit or implicit `any`, `as any`, non-null
  assertions used to bypass safety, or type/lint suppression comments. Prefer precise domain types,
  generics, discriminated unions, `unknown` with narrowing, and `import type` for type-only imports.
- Never use dynamic imports such as `import()` or variable module specifiers. Use explicit static
  imports.
- Keep functions at or below 50 lines and files at or below 750 lines outside tests. Split by
  responsibility, not into arbitrary pass-through fragments.
- Follow SOLID: one responsibility per module/class, extension through interfaces, substitutable
  implementations, narrow consumer-specific interfaces, and dependencies directed toward
  abstractions.
- Build deep modules with small, coherent interfaces that hide substantial implementation detail.
  Interface every meaningful seam so implementations can be replaced or extended without changing
  consumers. Avoid one-method wrappers that add no behavior.
- Use dependency injection rather than constructors, global singletons, or service locators inside
  business logic. Keep object construction at composition roots.
- Keep solutions simple (KISS). Prefer the Deno standard library, `@std` packages, or an existing
  project dependency over a custom implementation. Write the smallest clear solution that satisfies
  current requirements.
- Avoid duplication (DRY), but do not create an abstraction for accidental similarity. Extract
  shared behavior only after its contract is clear.
- Use meaningful names, small public APIs, immutable data where practical, and comments only for
  non-obvious constraints or rationale. Dead code, compatibility shims, speculative options, and
  unused abstractions are not clean code.

## Dependency injection with tsyringe

Use `tsyringe` for constructor injection and `reflect-metadata` as required by its decorator-based
injection. Enablement already lives in `deno.jsonc`.

- Define interfaces beside the layer that owns the dependency contract. Since TypeScript interfaces
  are erased, use typed injection tokens for interface bindings.
- Register implementations in `src/server/container.ts` (and the client's composition root when
  needed). Only composition roots may resolve from the root container.
- Inject dependencies through constructors. Do not instantiate repositories inside services,
  services inside endpoints, or import the container to resolve dependencies ad hoc.
- Register long-lived stateless services as singletons only when safe. Use request-scoped child
  containers for request-specific state; never store request data in a singleton.
- Inject contextual `@std/log` loggers or logger factories as dependencies. Bind the
  component/category when constructing the logger so callers do not repeatedly supply invoker
  information.
- Do not use DI to hide poor boundaries. A concrete utility with no external state or alternative
  implementation can remain a plain function.

## Backend: N-tier architecture with Hono

Follow the dependency direction **endpoint -> service -> repository -> database**. Interfaces invert
concrete dependencies where needed; only the composition root knows all concrete registrations.

| Layer        | Location                   | Owns                                                                                                                                                  | Must not do                                                                               |
| ------------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Endpoints    | `src/server/endpoints/`    | Hono route definitions, authentication/authorization hooks, input validation, output serialization, and translation of typed errors to HTTP responses | Query Drizzle, contain business rules, or call repositories directly                      |
| Services     | `src/server/services/`     | Use cases, orchestration, validation of business invariants, transactions, and domain decisions                                                       | Depend on Hono request/response types, construct SQL, or expose persistence-specific rows |
| Repositories | `src/server/repositories/` | Drizzle queries, persistence mapping, and narrow data-access interfaces                                                                               | Handle HTTP, make use-case decisions, or call services/endpoints                          |

Additional rules:

- Group each layer by feature when that improves cohesion, while preserving the layer boundaries
  above.
- Services consume repository interfaces; endpoints consume service interfaces. Return
  domain-oriented types rather than leaking Hono or Drizzle types across boundaries.
- Keep cross-cutting HTTP behavior in Hono middleware and register routes/middleware centrally.
  Follow [Hono best practices](https://hono.dev/docs/guides/best-practices), especially keeping
  applications composable and avoiding a giant controller.
- Put reusable server-only helpers in `src/server/libs/`; keep feature-private helpers beside that
  feature.
- Use the
  [N-tier architecture reference](https://medium.com/@segekaratas/understanding-n-tier-architecture-building-robust-and-scalable-applications-62db30a40b5)
  for separation-of-concerns guidance, not as a reason to add unnecessary layers.

## Frontend: React and Tailwind

- Build feature-oriented React components. Put truly shared components and hooks in
  `src/client/components` and `src/client/hooks`; put feature-private ones in that feature's
  `-components` and `-hooks` directories.
- Keep components focused on rendering and interaction. Move reusable behavior into hooks and non-UI
  logic into `src/client/libs` or `src/models` as appropriate.
- Prefer composition over prop drilling or large conditional components. Keep server state, form
  state, and derived UI state distinct; do not use effects for values that can be computed during
  rendering.
- Preserve accessibility: semantic HTML, labels, keyboard operation, focus management, appropriate
  ARIA only when native semantics are insufficient, and accessible loading/error/empty states.
- Use Tailwind utilities consistently, with responsive and state variants. Extract a component only
  for repeated structure/behavior, not merely to shorten a class list. Never construct Tailwind
  class names through unsafe dynamic interpolation that build-time scanning cannot detect.
- Use Tailwind CSS and the shared `cn()` utility for conditional class composition. Reuse existing
  components and established styles instead of writing new components or custom CSS whenever they
  can meet the requirement cleanly.
- Follow [Figma's UI design best practices](https://www.figma.com/best-practices/): consistent
  spacing and typography, clear hierarchy, reusable design patterns, responsive layouts, and usable
  contrast.

## PostgreSQL, Drizzle, and migrations

PostgreSQL is the datastore and Drizzle ORM is the only database access and migration toolchain.

- Declarative `src/db/schema/*.sql.ts` files are the source of truth for database definitions.
  Express tables, columns, keys, indexes, and relations there.
- **Never manually create or edit anything under `src/db/migrations/`**, including SQL migrations,
  snapshots, or the migration journal.
- Use `deno task db:generate` to generate migrations from schema changes, review the generated diff,
  and use `deno task migrate` to apply them.
- Treat generated migrations as immutable once created, especially after they have been applied
  anywhere. Make later changes in the `*.sql.ts` definitions and generate a new migration; never
  rewrite migration history.
- Repositories are the only server layer that imports Drizzle query APIs or database schema
  definitions. Keep credentials in environment/secret configuration, never source files or logs.
- Enable PostgreSQL row-level security on every operational table. Application runtime access must
  use a non-owner role without `BYPASSRLS`; migration ownership and runtime credentials remain
  separate.
- Establish a transaction-local actor ID and switch to the acting role's non-login PostgreSQL role
  with `SET LOCAL ROLE` before every operational repository operation. Inactive identities and
  identity lookups use a read-only role. Target RLS policies at these custom roles so rules remain
  enforceable when HTTP or UI authorization is bypassed; do not rely on service checks alone.
- John's switchable acting role is a take-home demo identity mechanism, not production
  authentication. It must not change his directory role or actor identity, and it must not weaken
  RLS policies.
- Use migrations deliberately and visibly. Do not silently change schemas from application startup
  code.

## Logging with `@std/log`

Use `@std/log`; do not use `console.log` for operational logging.

- Inject a component-bound logger (or a logger factory) so every message already carries its source
  context. Do not pass invoker details on each log call.
- Emit structured, consistently named fields such as `operation`, `requestId`, `entityId`,
  `durationMs`, and `outcome`. Keep event messages stable and put variable data in fields.
- `DEBUG`: detailed diagnostic state useful during development.
- `INFO`: meaningful lifecycle events and successful operations, not high-frequency noise.
- `WARN`: recovered degradation, retries, or unexpected input that was handled.
- `ERROR`: an operation failed and requires attention; log once with context and error cause.
- `CRITICAL`: process- or data-integrity-threatening failure.
- Never log credentials, tokens, passwords, full connection strings, or sensitive payloads. Avoid
  duplicate logging at every layer; log at the boundary that owns the outcome.

## Errors and propagation

- Define typed domain and infrastructure errors with stable error codes, independently of HTTP.
- Define HTTP-specific error classes at the HTTP layer, using a shared base type where useful:
  `BadRequestError` (400), `UnauthorizedError` (401), `ForbiddenError` (403), `NotFoundError` (404),
  `ConflictError` (409), and `InternalServerError` (500). Each type owns its HTTP status and stable
  public error code. Do not throw these HTTP types from domain services or repositories.
- Model expected failures with typed results or typed errors as appropriate; catch `unknown` and
  preserve the original cause when translating errors.
- Propagate failures through services and repositories without swallowing, stringifying, or
  replacing them with generic errors. Add context while retaining the cause.
- Throw `BadRequestError` for malformed HTTP input at the endpoint boundary. Translate typed domain
  and infrastructure failures to the appropriate HTTP error once in centralized Hono middleware.
  Return consistent typed payloads; do not expose stack traces, SQL, or secrets.
- Translate transport failures at the client boundary into typed UI-safe errors. Handle loading,
  failure, and retry behavior explicitly.
- Do not convert programmer defects into normal domain failures. Fail fast on violated invariants.

## Tests and TDD

Use test-driven development when practical: write a small failing behavioral test, implement the
minimum change, then refactor while keeping the test green. Do not add tests merely to increase
coverage.

| Directory            | Purpose                                                                                                                      |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `tests/unit/`        | Fast, isolated behavior of functions/classes/modules. Replace external seams with focused test doubles.                      |
| `tests/integration/` | Real interactions across boundaries, especially repositories with PostgreSQL, service/repository flows, and Hono middleware. |
| `tests/acceptance/`  | User-visible workflows through the public HTTP/UI surface, including meaningful success and failure paths.                   |

- Name files `*.test.ts` or `*.test.tsx` so Deno discovers them recursively.
- Test observable dynamic behavior: outputs, state transitions, interactions, persistence, and error
  propagation. **Do not test that a constant exists, that a type/schema declaration is present, or
  that implementation details merely echo their inputs.**
- Cover meaningful edge cases and failure paths. Tests must be deterministic, isolated, independent
  of execution order, and safe to run together.
- Keep fixtures and helpers shared when they reduce real duplication. Do not mock so deeply that
  tests only validate their own setup.
- Run `deno task test` when logs aid diagnosis and `deno task test::quiet` for normal quiet
  execution. Run `deno task check` after changes.

## Infrastructure

`src/infra` owns all deployment/runtime definitions.

- The ephemeral environment has exactly two application-level containers: one PostgreSQL container
  and one application container containing the Deno server and built React client assets.
- Use `denoland/deno:alpine` as the base image for the application Dockerfile. Use a PostgreSQL
  image for the database container; do not install PostgreSQL inside the Deno application image.
- Keep build, runtime configuration, health checks, volume declarations, networking, and
  environment-variable contracts in `src/infra` rather than scattering deployment logic through
  application layers.
- `deno task eph` must build local changes before startup. `deno task eph:down` cleans up ephemeral
  data; do not run destructive cleanup against a non-ephemeral environment.
