import { UserRole } from '../enums/user-role.enum.js';

export interface AuthenticatedRequest {
  user?: {
    id: number;
    role: UserRole;
  };
}