import type { INestApplication } from "@nestjs/common";
import type { CorsOptions } from "@nestjs/common/interfaces/external/cors-options.interface";
import { ConfigService } from "@nestjs/config";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { toNodeHandler } from "better-auth/node";
import express from "express";
import helmet from "helmet";
import { requestIdMiddleware } from "./common/middleware/request-id.middleware";
import { requestLoggingMiddleware } from "./common/middleware/request-logging.middleware";
import { createValidationPipe } from "./common/pipes/validation.pipe";
import { NodeEnvironment } from "./config/env.validation";
import {
  AUTH,
  AUTH_COOKIE_AUTH_NAME,
  AUTH_COOKIE_NAME,
} from "./modules/auth/auth.constants";
import { type AuthInstance, getAuthBasePath } from "./modules/auth/create-auth";
import { authBodyLimitMiddleware } from "./modules/auth/middleware/auth-body-limit.middleware";
import { authClientIpMiddleware } from "./modules/auth/middleware/auth-client-ip.middleware";

const API_DOCS_PATH = "docs";
const BODY_SIZE_LIMIT = "100kb";

export function configureApp(app: INestApplication): void {
  const configService = app.get(ConfigService);
  const nodeEnv = configService.getOrThrow<NodeEnvironment>("NODE_ENV");
  const apiPrefix = configService.getOrThrow<string>("API_PREFIX");
  const frontendUrl = configService.getOrThrow<string>("FRONTEND_URL");
  const swaggerEnabled = configService.getOrThrow<boolean>("SWAGGER_ENABLED");
  const authBasePath = getAuthBasePath(apiPrefix);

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
    credentials: true,
  };
  app.enableCors(corsOptions);

  // Better Auth must receive the raw request stream, so mount its handler
  // before the JSON/urlencoded body parsers used by the rest of the API.
  const auth = app.get<AuthInstance>(AUTH);
  app.use(authBasePath, authClientIpMiddleware);
  app.use(authBasePath, authBodyLimitMiddleware);
  app.use(authBasePath, toNodeHandler(auth));
  app.use(express.json({ limit: BODY_SIZE_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: BODY_SIZE_LIMIT }));

  app.setGlobalPrefix(apiPrefix);
  app.useGlobalPipes(createValidationPipe());

  if (swaggerEnabled && nodeEnv !== NodeEnvironment.Production) {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("FreshCart AI API")
      .setDescription("AI-native grocery shopping platform")
      .setVersion("1.0")
      .addTag(
        "auth",
        `Better Auth email/password endpoints mounted at ${authBasePath} (sign-up/email, sign-in/email, get-session, sign-out, update-user).`,
      )
      .addCookieAuth(
        AUTH_COOKIE_NAME,
        {
          type: "apiKey",
          description:
            "Better Auth session cookie (HttpOnly, SameSite=Lax). In production the cookie carries the __Secure- prefix and Secure flag.",
        },
        AUTH_COOKIE_AUTH_NAME,
      )
      .build();
    const documentFactory = () =>
      SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(API_DOCS_PATH, app, documentFactory);
  }
}
