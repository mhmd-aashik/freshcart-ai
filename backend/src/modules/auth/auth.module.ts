import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";

import { DatabaseModule } from "../../database/database.module";
import { AdminAccessController } from "./admin-access.controller";
import { AUTH } from "./auth.constants";
import { authProviders } from "./auth.provider";
import { AuthService } from "./auth.service";
import { AuthGuard } from "./guards/auth.guard";
import { RolesGuard } from "./guards/roles.guard";
import { UsersMeController } from "./users-me.controller";

@Module({
  imports: [DatabaseModule],
  controllers: [UsersMeController, AdminAccessController],
  providers: [
    ...authProviders,
    AuthService,
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  exports: [AUTH, AuthService],
})
export class AuthModule {}
