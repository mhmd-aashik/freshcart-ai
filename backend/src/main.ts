import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { configureApp } from "./app.setup";
import { JsonLogger } from "./common/logger/json-logger";
import type { NodeEnvironment } from "./config/env.validation";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
    bodyParser: false,
  });
  app.useLogger(new JsonLogger());
  configureApp(app);
  app.enableShutdownHooks();

  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>("PORT");
  const apiPrefix = configService.getOrThrow<string>("API_PREFIX");
  const nodeEnv = configService.getOrThrow<NodeEnvironment>("NODE_ENV");

  await app.listen(port);

  const logger = new Logger("Bootstrap");
  logger.log({
    message: "FreshCart AI API listening",
    port,
    apiPrefix,
    environment: nodeEnv,
  });
}

void bootstrap().catch((error: unknown) => {
  new JsonLogger().error(
    "Failed to start FreshCart AI API",
    error instanceof Error ? error.stack : undefined,
    "Bootstrap",
  );
  process.exit(1);
});
