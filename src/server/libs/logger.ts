import { ConsoleHandler, getLogger, type Logger, type LogRecord, setup } from "@std/log";

export const LOGGER = Symbol("Logger");

export function configureLogging(): Logger {
  const requested = (Deno.env.get("LOG_LEVEL") ?? "INFO").toUpperCase();
  if (requested === "OFF") return getLogger("server");
  const level = requested === "DEBUG" || requested === "WARN" || requested === "ERROR"
    ? requested
    : "INFO";
  setup({
    handlers: {
      json: new ConsoleHandler(level, { formatter: formatJson }),
    },
    loggers: {
      server: { level, handlers: ["json"] },
    },
  });
  return getLogger("server");
}

function formatJson(record: LogRecord): string {
  const fields: Record<string, unknown> = {};
  for (const argument of record.args) {
    if (typeof argument === "object" && argument !== null && !Array.isArray(argument)) {
      Object.assign(fields, argument);
    }
  }
  return JSON.stringify({
    timestamp: record.datetime.toISOString(),
    level: record.levelName,
    message: record.msg,
    ...fields,
  });
}
