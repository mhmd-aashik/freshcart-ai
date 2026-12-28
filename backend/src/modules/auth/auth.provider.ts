import type { Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

import type { NodeEnvironment } from "../../config/env.validation";
import { DATABASE } from "../../database/database.constants";
import type { Database } from "../../database/database.types";
import { AUTH } from "./auth.constants";
import { createAuth, type AuthInstance } from "./create-auth";

export const authProviders: Provider[] = [
  {
    provide: AUTH,
    inject: [DATABASE, ConfigService],
    useFactory: (db: Database, configService: ConfigService): AuthInstance =>
      createAuth(db, {
        nodeEnv: configService.getOrThrow<NodeEnvironment>("NODE_ENV"),
        apiPrefix: configService.getOrThrow<string>("API_PREFIX"),
        frontendUrl: configService.getOrThrow<string>("FRONTEND_URL"),
        betterAuthUrl: configService.getOrThrow<string>("BETTER_AUTH_URL"),
        betterAuthSecret:
          configService.getOrThrow<string>("BETTER_AUTH_SECRET"),
      }),
  },
];
