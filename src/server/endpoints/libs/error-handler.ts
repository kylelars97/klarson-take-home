import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import type { Logger } from "@std/log";
import type { ApiErrorResponse, AppEnv } from "./middleware.ts";
import { translateError } from "../../libs/http-errors.ts";

export function createErrorHandler(logger: Logger) {
  return (error: Error, context: Context<AppEnv>) => {
    const translated = translateError(error);
    if (translated.status >= 500) {
      logger.error("request.failed", {
        requestId: context.get("requestId"),
        code: translated.code,
        error,
      });
    } else {
      logger.warn("request.rejected", {
        requestId: context.get("requestId"),
        code: translated.code,
        message: translated.message,
      });
    }
    const body: ApiErrorResponse = {
      error: {
        code: translated.code,
        message: translated.message,
        ...(translated.details ? { details: translated.details } : {}),
      },
    };
    return context.json(body, translated.status as ContentfulStatusCode);
  };
}
