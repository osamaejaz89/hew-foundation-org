import {
  useMutation,
  useQuery,
  UseMutationOptions,
  UseQueryOptions,
} from "@tanstack/react-query";
import axios, { AxiosError, AxiosResponse } from "axios";
import { env } from '../config/env.config';

// Base for API calls: [ip]:[port]/api (paths like /user/login, /admin/families)
const BASE_URL = env.API_BASE_URL;

let refreshPromise: Promise<string | null> | null = null;

const clearSessionAndRedirect = () => {
  localStorage.removeItem("authToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = localStorage.getItem("refreshToken");
      if (!refreshToken) return null;

      const response = await axios.post(
        `${BASE_URL}/user/refresh_token`,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } }
      );

      const accessToken =
        response?.data?.accessToken || response?.data?.token || null;
      const nextRefresh = response?.data?.refreshToken || refreshToken;
      if (!accessToken) return null;

      localStorage.setItem("authToken", accessToken);
      localStorage.setItem("refreshToken", nextRefresh);
      return accessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

// Utility to handle the API request
export const apiRequest = async <T>(
  endpoint: string,
  method: string,
  data?: any,
  retry = true
): Promise<T> => {
  try {
    const token = localStorage.getItem("authToken");
    const fullUrl = endpoint.startsWith('http')
      ? endpoint
      : `${BASE_URL}/${endpoint}`;

    const response: AxiosResponse<T> = await axios({
      method,
      url: fullUrl,
      data,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    return response.data;
  } catch (error: any) {
    const status = error?.response?.status;
    const isAuthPath =
      endpoint.includes("user/login") ||
      endpoint.includes("user/admin-login") ||
      endpoint.includes("user/refresh_token");

    if (status === 401 && retry && !isAuthPath) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        return apiRequest<T>(endpoint, method, data, false);
      }
      clearSessionAndRedirect();
    }

    throw new Error(error?.response?.data?.message || "An error occurred");
  }
};

// API hook for querying data (GET requests)
export const useApiQuery = <T>(
  endpoint: string,
  options: UseQueryOptions<T, AxiosError> = {}
) => {
  return useQuery<T, AxiosError>({
    queryKey: [endpoint],
    queryFn: () => apiRequest<T>(endpoint, "GET"),
    ...options
  });
};

interface CustomMutationOptions<T> extends UseMutationOptions<T, AxiosError, any> {
  method?: string;
}

// API hook for mutations (POST, PUT, DELETE requests)
export const useApiMutation = <T>(
  endpoint: string,
  options: CustomMutationOptions<T> = {}
) => {
  return useMutation<T, AxiosError, any>({
    ...options,
    mutationFn: options.mutationFn || ((data) => apiRequest<T>(endpoint, options.method || "POST", data))
  });
};

export const useApiMutationPut = <T>(
  endpoint: string,
  options: UseMutationOptions<T, AxiosError, any, unknown> = {}
) => {
  return useMutation<T, AxiosError, any>({
    ...options,
    mutationFn: (data) => apiRequest<T>(endpoint, "PUT", data),
  });
};

export const useApiMutationDelete = <T>(
  endpoint: string,
  options: UseMutationOptions<T, AxiosError, any, unknown> = {}
) => {
  return useMutation<T, AxiosError, any>({
    ...options,
    mutationFn: (data) => apiRequest<T>(endpoint, "DELETE", data),
  });
};

export const useApiMutationPatch = <T>(
  endpoint: string,
  options: UseMutationOptions<T, AxiosError, any, unknown> = {}
) => {
  return useMutation<T, AxiosError, any>({
    ...options,
    mutationFn: (data) => apiRequest<T>(endpoint, "PATCH", data),
  });
};
