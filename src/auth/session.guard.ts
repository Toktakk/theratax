import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';

export type RequestWithUserId = {
  headers: { authorization?: string };
  userId: number;
};

export function bearerToken(authorization: string | undefined): string | null {
  if (authorization === undefined || !authorization.startsWith('Bearer ')) {
    return null;
  }
  const token = authorization.slice('Bearer '.length);
  return token.length === 0 ? null : token;
}

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithUserId>();
    const token = bearerToken(request.headers.authorization);
    if (token === null) {
      throw new UnauthorizedException('Unauthorized');
    }
    const user = await this.auth.userForToken(token);
    if (user === null) {
      throw new UnauthorizedException('Unauthorized');
    }
    request.userId = user.id;
    return true;
  }
}
