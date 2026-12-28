import type { LoggerService } from "@nestjs/common";

type LogLevel = "debug" | "info" | "warn" | "error" | "fatal";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export class JsonLogger implements LoggerService {
  log(message: unknown, context?: string): void {
    this.write("info", message, context);
  }

  error(message: unknown, stack?: string, context?: string): void {
    this.write("error", message, context, stack ? { stack } : undefined);
  }

  warn(message: unknown, context?: string): void {
    this.write("warn", message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write("debug", message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write("debug", message, context);
  }

  fatal(message: unknown, context?: string): void {
    this.write("fatal", message, context);
  }

  private write(
    level: LogLevel,
    message: unknown,
    context?: string,
    extra?: Record<string, unknown>,
  ): void {
    const payload: Record<string, unknown> = {
      timestamp: new Date().toISOString(),
      level,
      ...(context ? { context } : {}),
    };

    if (isRecord(message)) {
      Object.assign(payload, message);
    } else if (message instanceof Error) {
      payload.message = message.message;
      if (message.stack) {
        payload.stack = message.stack;
      }
    } else {
      payload.message = typeof message === "string" ? message : String(message);
    }

    if (extra) {
      Object.assign(payload, extra);
    }

    const line = `${JSON.stringify(payload)}\n`;
    if (level === "error" || level === "fatal") {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }
}
