import type { NextFunction, Request, Response } from "express";

import { AUTH_CLIENT_IP_HEADER } from "../auth.constants";

/**
 * Overwrites the client IP header Better Auth uses for rate limiting with the
 * actual socket peer address. Any incoming value from the client is discarded.
 */
export function authClientIpMiddleware(
  request: Request,
  _response: Response,
  next: NextFunction,
): void {
  const clientIp = request.socket.remoteAddress;
  if (clientIp) {
    request.headers[AUTH_CLIENT_IP_HEADER] = clientIp;
  } else {
    delete request.headers[AUTH_CLIENT_IP_HEADER];
  }
  next();
}
