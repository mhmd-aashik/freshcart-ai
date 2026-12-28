import { Inject, Injectable } from "@nestjs/common";

import { AUTH } from "./auth.constants";
import { toAuthenticatedUser, type AuthenticatedSession } from "./auth.types";
import type { AuthInstance } from "./create-auth";

@Injectable()
export class AuthService {
  constructor(@Inject(AUTH) private readonly auth: AuthInstance) {}

  async getSession(headers: Headers): Promise<AuthenticatedSession | null> {
    const result = await this.auth.api.getSession({
      headers,
      returnHeaders: true,
    });
    if (!result.response) {
      return null;
    }
    return {
      user: toAuthenticatedUser(result.response.user),
      responseHeaders: result.headers,
    };
  }
}
