import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RequestWithUserId } from './session.guard.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): number => {
    const request = context.switchToHttp().getRequest<RequestWithUserId>();
    return request.userId;
  },
);
