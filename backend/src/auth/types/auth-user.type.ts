import { Role } from '@prisma/client';
import { Request } from 'express';

export interface JwtPayload {
  sub: string;
  role: Role;
}

export interface AuthUser {
  id: string;
  username: string;
  name: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user: AuthUser;
}