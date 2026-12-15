const DATABASE_NAME = "aircraft_maintenance";
const ADMIN_USER = "maintenance_admin";
const ADMIN_PASSWORD = "maintenance_admin_demo";
const APP_USER = "maintenance_app";
const APP_PASSWORD = "maintenance_app_demo";

let containerName: string | null = null;

try {
  const environment = await testEnvironment();
  environment.LOG_LEVEL = Deno.args[0] === "quiet" ? "OFF" : "DEBUG";
  await run("deno", testArgs(Deno.args[0] === "quiet"), environment);
} finally {
  if (containerName) {
    await removeContainer(containerName);
  }
}

async function testEnvironment(): Promise<Record<string, string>> {
  const configured = Deno.env.toObject();
  const hasRuntime = Boolean(configured.DATABASE_URL);
  const hasMigration = Boolean(configured.MIGRATION_DATABASE_URL);
  if (hasRuntime || hasMigration) {
    if (!hasRuntime || !hasMigration) {
      throw new Error("Set both DATABASE_URL and MIGRATION_DATABASE_URL, or set neither.");
    }
    return configured;
  }
  return await startDatabase();
}

async function startDatabase(): Promise<Record<string, string>> {
  const name = `aircraft-maintenance-tests-${crypto.randomUUID().slice(0, 8)}`;
  containerName = name;
  await run("docker", [
    "run",
    "-d",
    "--rm",
    "--name",
    name,
    "-e",
    `POSTGRES_DB=${DATABASE_NAME}`,
    "-e",
    `POSTGRES_USER=${ADMIN_USER}`,
    "-e",
    `POSTGRES_PASSWORD=${ADMIN_PASSWORD}`,
    "-p",
    "127.0.0.1::5432",
    "postgres:17-alpine",
  ]);
  await waitForPostgres(name);
  const port = await containerPort(name);
  const adminUrl = `postgres://${ADMIN_USER}:${ADMIN_PASSWORD}@127.0.0.1:${port}/${DATABASE_NAME}`;
  const runtimeUrl = `postgres://${APP_USER}:${APP_PASSWORD}@127.0.0.1:${port}/${DATABASE_NAME}`;
  const environment = {
    ...Deno.env.toObject(),
    DATABASE_URL: runtimeUrl,
    MIGRATION_DATABASE_URL: adminUrl,
  };
  await run("deno", ["task", "migrate"], environment);
  await run("deno", ["task", "db:seed"], environment);
  return environment;
}

async function containerPort(name: string): Promise<string> {
  const mapping = await capture("docker", ["port", name, "5432/tcp"]);
  const port = mapping.split(":").pop();
  if (!port) throw new Error("Could not determine the test database port.");
  return port;
}

async function waitForPostgres(name: string): Promise<void> {
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      await capture("docker", [
        "exec",
        name,
        "pg_isready",
        "-U",
        ADMIN_USER,
        "-d",
        DATABASE_NAME,
      ]);
      return;
    } catch {
      await delay(500);
    }
  }
  throw new Error("Timed out waiting for the test database.");
}

function testArgs(quiet: boolean): string[] {
  return [
    "test",
    "--allow-all",
    "--check",
    ...(quiet ? ["--quiet"] : []),
    "--trace-ops",
    "--trace-leaks",
    "tests/",
  ];
}

async function run(command: string, args: string[], env?: Record<string, string>): Promise<void> {
  const result = await new Deno.Command(command, {
    args,
    ...(env ? { env } : {}),
    stdout: "inherit",
    stderr: "inherit",
  }).spawn().status;
  if (!result.success) {
    throw new Error(`${command} exited with code ${result.code}.`);
  }
}

async function capture(command: string, args: string[]): Promise<string> {
  const result = await new Deno.Command(command, {
    args,
    stdout: "piped",
    stderr: "piped",
  }).output();
  if (!result.success) {
    const error = new TextDecoder().decode(result.stderr).trim();
    throw new Error(error || `${command} exited with code ${result.code}.`);
  }
  return new TextDecoder().decode(result.stdout).trim();
}

async function removeContainer(name: string): Promise<void> {
  try {
    await capture("docker", ["rm", "-f", name]);
  } catch {
    // The test container may already have exited and removed itself.
  }
}

function delay(milliseconds: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<void>();
  setTimeout(resolve, milliseconds);
  return promise;
}
