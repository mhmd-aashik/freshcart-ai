import { Logger, type Provider } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import { DATABASE, DATABASE_POOL } from "./database.constants";
import * as schema from "./schema";
import type { Database } from "./database.types";

const poolLogger = new Logger("DatabasePool");

export const databaseProviders: Provider[] = [
  {
    provide: DATABASE_POOL,
    inject: [ConfigService],
    useFactory: (configService: ConfigService): Pool => {
      const pool = new Pool({
        connectionString: configService.getOrThrow<string>("DATABASE_URL"),
        min: configService.getOrThrow<number>("DATABASE_POOL_MIN"),
        max: configService.getOrThrow<number>("DATABASE_POOL_MAX"),
        connectionTimeoutMillis: 5_000,
        idleTimeoutMillis: 30_000,
      });

      pool.on("error", (error) => {
        poolLogger.error({
          message: "Unexpected PostgreSQL pool error",
          errorName: error.name,
        });
      });

      return pool;
    },
  },
  {
    provide: DATABASE,
    inject: [DATABASE_POOL],
    useFactory: (pool: Pool): Database => drizzle(pool, { schema }),
  },
];
