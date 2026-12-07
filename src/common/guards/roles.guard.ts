
import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';

import { UserRole } from '../enums/user-role.enum.js';
import { ROLES_KEY } from '../decorators/roles.decorator.js';

interface AuthenticatedRequest {
  user?: {
    id: number;
    role: UserRole;
  };
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // إذا لم يتم تحديد أدوار مطلوبة، نسمح بالمرور
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request =
      context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;

    // نتحقق من وجود المستخدم وأن دوره مسموح
    return !!user && requiredRoles.includes(user.role);
  }
}
