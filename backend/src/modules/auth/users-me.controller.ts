import { Controller, Get } from "@nestjs/common";
import {
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from "@nestjs/swagger";

import { AUTH_COOKIE_AUTH_NAME } from "./auth.constants";
import type { AuthenticatedUser } from "./auth.types";
import { CurrentUser } from "./decorators/current-user.decorator";
import { CurrentUserDto } from "./dto/current-user.dto";

@ApiTags("users")
@ApiCookieAuth(AUTH_COOKIE_AUTH_NAME)
@Controller("users")
export class UsersMeController {
  @Get("me")
  @ApiOperation({ summary: "Get the authenticated user" })
  @ApiOkResponse({
    description: "Safe profile fields for the authenticated user",
    type: CurrentUserDto,
  })
  @ApiUnauthorizedResponse({
    description: "A valid session cookie is required",
  })
  getCurrentUser(@CurrentUser() user: AuthenticatedUser): CurrentUserDto {
    return new CurrentUserDto(user);
  }
}
