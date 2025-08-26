import axios, { AxiosError } from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/v1';

// Create axios instance for auth
const authApi = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Important for cookies
});

// Types
export interface User {
  id: string;
  name: string;
  email: string;
  photoURL?: string;
  role: string;
  isEmailVerified: boolean;
  provider?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  message?: string;
}

export interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

// Token management
let accessToken: string | null = null;

export const setAccessToken = (token: string | null) => {
  accessToken = token;
  if (token) {
    authApi.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete authApi.defaults.headers.common['Authorization'];
  }
};

export const getAccessToken = () => accessToken;

// Request interceptor
authApi.interceptors.request.use(
  (config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
authApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const response = await authApi.post<AuthResponse>('/auth/refresh');
        setAccessToken(response.data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`;
        return authApi(originalRequest);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        setAccessToken(null);
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Auth service
export const authService = {
  // Signup
  signup: async (name: string, email: string, password: string): Promise<AuthResponse> => {
    const response = await authApi.post<AuthResponse>('/auth/signup', {
      name,
      email,
      password,
    });
    setAccessToken(response.data.accessToken);
    return response.data;
  },

  // Login
  login: async (email: string, password: string): Promise<AuthResponse> => {
    const response = await authApi.post<AuthResponse>('/auth/login', {
      email,
      password,
    });
    setAccessToken(response.data.accessToken);
    return response.data;
  },

  // Logout
  logout: async (): Promise<void> => {
    try {
      await authApi.post('/auth/logout');
    } finally {
      setAccessToken(null);
    }
  },

  // Refresh token
  refreshToken: async (): Promise<AuthResponse> => {
    const response = await authApi.post<AuthResponse>('/auth/refresh');
    setAccessToken(response.data.accessToken);
    return response.data;
  },

  // Get current user
  getCurrentUser: async (): Promise<{ user: User }> => {
    const response = await authApi.get<{ user: User }>('/users/me');
    return response.data;
  },

  // Forgot password
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const response = await authApi.post<{ message: string }>('/auth/forgot-password', {
      email,
    });
    return response.data;
  },

  // Reset password
  resetPassword: async (token: string, password: string): Promise<{ message: string }> => {
    const response = await authApi.post<{ message: string }>('/auth/reset-password', {
      token,
      password,
    });
    return response.data;
  },

  // Google OAuth token exchange
  googleAuth: async (idToken: string): Promise<AuthResponse> => {
    const response = await authApi.post<AuthResponse>('/auth/google/token', {
      idToken,
    });
    setAccessToken(response.data.accessToken);
    return response.data;
  },

  // Verify email
  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const response = await authApi.post<{ message: string }>('/auth/verify-email', {
      token,
    });
    return response.data;
  },

  // Change password
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const response = await authApi.post<{ message: string }>('/users/me/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  // Update profile
  updateProfile: async (data: { name?: string; photoURL?: string }): Promise<{ user: User }> => {
    const response = await authApi.patch<{ user: User }>('/users/me', data);
    return response.data;
  },
};

export default authApi;