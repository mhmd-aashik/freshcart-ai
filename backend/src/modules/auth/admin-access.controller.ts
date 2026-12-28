import { Controller, Get } from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import type { AuthenticatedUser } from "./auth.types";
import { AUTH_COOKIE_AUTH_NAME } from "./auth.constants";
import { CurrentUser } from "./decorators/current-user.decorator";
import { Roles } from "./decorators/roles.decorator";
import { AdminAccessResponseDto } from "./dto/admin-access-response.dto";

@ApiTags("admin")
@ApiCookieAuth(AUTH_COOKIE_AUTH_NAME)
@Controller("admin")
export class AdminAccessController {
  @Get("access-check")
  @Roles("admin")
  @ApiOperation({ summary: "Verify that the current user has admin access" })
  @ApiOkResponse({
    description: "The authenticated user has the admin role",
    type: AdminAccessResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: "A valid session cookie is required",
  })
  @ApiForbiddenResponse({
    description: "The authenticated user does not have the admin role",
  })
  checkAccess(@CurrentUser() user: AuthenticatedUser): AdminAccessResponseDto {
    return new AdminAccessResponseDto(user.id);
  }
}
