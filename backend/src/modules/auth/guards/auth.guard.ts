import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { fromNodeHeaders } from "better-auth/node";
import type { Response } from "express";

import { IS_PUBLIC_KEY } from "../auth.constants";
import { AuthService } from "../auth.service";
import type { AuthenticatedRequest } from "../auth.types";

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.authService.getSession(
      fromNodeHeaders(request.headers),
    );
    if (!session) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Authentication required",
      });
    }

    // Forward any refreshed session cookie issued while validating the session.
    const response = context.switchToHttp().getResponse<Response>();
    for (const cookie of session.responseHeaders.getSetCookie()) {
      response.append("Set-Cookie", cookie);
    }

    request.user = session.user;
    return true;
  }
}
