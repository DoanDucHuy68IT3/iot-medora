export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;

  data: {
    id: number;
    name: string;
    email: string;
  };

  token?: string;
  accessToken?: string;
}

export interface UserSession {
  id: number;
  name: string;
  email: string;
  token?: string;
}