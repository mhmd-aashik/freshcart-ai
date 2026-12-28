import type { INestApplication } from "@nestjs/common";
import type { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { requestIdMiddleware } from "./common/middleware/request-id.middleware";
import { requestLoggingMiddleware } from "./common/middleware/request-logging.middleware";
import { createValidationPipe } from "./common/pipes/validation.pipe";
import { NodeEnvironment } from "./config/env.validation";

const API_DOCS_PATH = "docs";

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const nodeEnv = configService.getOrThrow<NodeEnvironment>("NODE_ENV");
  const apiPrefix = configService.getOrThrow<string>("API_PREFIX");
  const frontendUrl = configService.getOrThrow<string>("FRONTEND_URL");
  const swaggerEnabled = configService.getOrThrow<boolean>("SWAGGER_ENABLED");

  app.use(requestIdMiddleware);
  app.use(requestLoggingMiddleware);
  app.use(
    helmet({
      contentSecurityPolicy:
        nodeEnv === NodeEnvironment.Production ? undefined : false,
    }),
  );
  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      callback(null, !origin || origin === frontendUrl);
    },
  };
  app.enableCors(corsOptions);
  app.setGlobalPrefix(apiPrefix);
  app.useGlobalPipes(createValidationPipe());

  if (swaggerEnabled && nodeEnv !== NodeEnvironment.Production) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("FreshCart AI API")
      .setDescription("AI-native grocery shopping platform")
      .setVersion("1.0")
      .build();
    const documentFactory = () =>
      SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(API_DOCS_PATH, app, documentFactory);
  }
}
