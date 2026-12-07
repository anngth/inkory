import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Attaches req.user when a valid JWT is present, but never rejects the
 * request: anonymous or invalid-token requests continue with req.user = null.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
  handleRequest<TUser = any>(_err: unknown, user: TUser): TUser | null {
    return user || null;
  }
}
