import { useMutation } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { apiRequest } from './useApi';

interface LoginCredentials {
  email: string;
  password: string;
}

interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    _id: string;
    email: string;
    name: string;
    type: string;
    status: string;
  };
}

export const useLogin = () => {
  return useMutation({
    mutationFn: async (credentials: LoginCredentials) => {
      return apiRequest<LoginResponse>('user/admin-login', 'POST', credentials);
    },
    onSuccess: (response) => {
      try {
        localStorage.setItem('authToken', response.token);
        if (response.refreshToken) {
          localStorage.setItem('refreshToken', response.refreshToken);
        }

        const userToStore = {
          name: response.user.name || 'Admin',
          role: response.user.type || 'Administrator',
        };

        localStorage.setItem('user', JSON.stringify(userToStore));
        window.location.href = '/home';
        toast.success('Login successful!');
      } catch (error) {
        console.error('Storage error:', error);
        toast.error('Error storing user data');
      }
    },
    onError: (error: any) => {
      console.error('Login error:', error);
      toast.error(error.message || 'Login failed');
    },
  });
};
