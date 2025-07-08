export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  role: string;
  subscription: {
    plan: string;
    status: string;
    expiresAt?: string;
  };
  preferences: {
    theme: string;
    language: string;
    notifications: {
      email: boolean;
      collaboration: boolean;
      exports: boolean;
    };
  };
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  name: string;
  email: string;
  password: string;
}