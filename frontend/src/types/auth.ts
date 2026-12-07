export type Role = 'ADMIN' | 'PETUGAS';

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  mustChangePassword: boolean;
}

export interface LoginResult {
  accessToken: string;
  user: AuthUser;
}

export interface AuthProfile extends AuthUser {
  phone: string;
  email: string | null;
}