import type { User, UserRole } from '@app-types/index';

import { currentApp } from './currentApp';

// kept per app, so switching apps does not sign anyone out
const TOKEN_KEY = `access_token:${currentApp()}`;
const ROLE_KEY = `user_role:${currentApp()}`;
const USER_KEY = `user_data:${currentApp()}`;

export const storage = {
  getToken: (): string | null => {
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token: string): void => {
    localStorage.setItem(TOKEN_KEY, token);
  },

  getRole: (): UserRole | null => {
    const role = localStorage.getItem(ROLE_KEY);
    return role as UserRole | null;
  },

  setRole: (role: UserRole): void => {
    localStorage.setItem(ROLE_KEY, role);
  },

  getUser: (): User | null => {
    const user = localStorage.getItem(USER_KEY);
    return user ? JSON.parse(user) : null;
  },

  setUser: (user: User): void => {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  clearAuth: (): void => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ROLE_KEY);
    localStorage.removeItem(USER_KEY);
  },

  isAuthenticated: (): boolean => {
    return !!localStorage.getItem(TOKEN_KEY);
  },
};
