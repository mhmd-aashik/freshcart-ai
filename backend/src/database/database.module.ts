import { Module } from "@nestjs/common";

import { DATABASE } from "./database.constants";
import { databaseProviders } from "./database.provider";
import { DatabaseService } from "./database.service";

@Module({
  providers: [...databaseProviders, DatabaseService],
  exports: [DATABASE, DatabaseService],
})
export class DatabaseModule {}
