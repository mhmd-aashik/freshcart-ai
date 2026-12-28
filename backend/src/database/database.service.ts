import {
  Inject,
  Injectable,
  Logger,
  type OnModuleDestroy,
} from "@nestjs/common";
import { sql } from "drizzle-orm";
import type { Pool } from "pg";

import { DATABASE, DATABASE_POOL } from "./database.constants";
import type { Database } from "./database.types";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);

  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(DATABASE_POOL) private readonly pool: Pool,
  ) {}

  async isReady(): Promise<boolean> {
    try {
      await this.db.execute(sql`select 1`);
      return true;
    } catch (error: unknown) {
      this.logger.warn({
        message: "Database readiness check failed",
        errorName: error instanceof Error ? error.name : typeof error,
      });
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
    this.logger.log("PostgreSQL connection pool closed");
  }
}
