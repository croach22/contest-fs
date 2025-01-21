/* eslint-disable @typescript-eslint/no-explicit-any */
import { redirect } from 'next/navigation';

/** 
 * Utility: check if we're in the browser (client) or server (SSR).
 */
function isBrowser() {
  return typeof window !== 'undefined';
}

/**
 * List of statuses considered successful.
 */
const SUCCESS_STATUSES = [200, 201, 204, 206];

/** 
 * Our unified type for API responses.
 */
export interface ApiResponse<T> {
  data?: T;
  error?: string;
}

/**
 * The main ApiService class that wraps fetch calls with:
 * - Auth token retrieval via Clerk
 * - Error handling
 * - Redirection on 401
 */
export class ApiService {
  private readonly baseUrl: string;
  private authToken?: string | null;

  constructor() {
    // Basic setup for base URL
    this.baseUrl = process.env.NEXT_PUBLIC_API_V2_SERVER ?? '';
  }

  /**
   * Force-set the token or fetch a new one if none is provided.
   */
  public async setAuthToken(token: string | null) {
    this.authToken = token;
  }

  /**
   * Build a query string for any provided parameters.
   */
  private buildQueryString(parameters?: Record<string, any> | null) {
    if (!parameters) return '';
    const params = new URLSearchParams();
    Object.entries(parameters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });
    return params.toString() ? `?${params.toString()}` : '';
  }

  /**
   * Core method to unify fetch calls.
   */
  private async callApi<T>(
    method: string,
    endpoint: string,
    options?: {
      body?: any;
      parameters?: Record<string, any> | null;
    }
  ): Promise<ApiResponse<T>> {
    const { body, parameters } = options || {};
    const queryString = this.buildQueryString(parameters);
    const url = `${this.baseUrl}/${endpoint}${queryString}`;

    const fetchOptions: RequestInit = {
      method,
      // We are removing any CORS/credentials checks here
      headers: {
        'Content-Type': 'application/json',
        Authorization: this.authToken ? this.authToken : '',
      },
    };

    // Only attach body if method supports it
    if (['POST', 'PUT', 'PATCH'].includes(method) && body) {
      fetchOptions.body = JSON.stringify(body);
    }

    try {
      const response = await fetch(url, fetchOptions);

      if (!SUCCESS_STATUSES.includes(response.status)) {
        // Not a successful status => handle as error
        return this.handleError<T>(response, endpoint);
      }

      // Attempt JSON parse if present
      let data: T | undefined;
      try {
        data = (await response.json()) as T;
      } catch {
        // If no JSON body or parse fails, it remains undefined
        data = undefined;
      }

      return { data };
    } catch (error: any) {
      // Network or other unexpected errors
      return { error: error?.message || 'Unknown error' };
    }
  }

  /**
   * Handle non-2XX responses, including 401 → redirect to /sign-in.
   */
  private async handleError<T>(
    response: Response,
    endpoint: string
  ): Promise<ApiResponse<T>> {
    if (response.status === 401) {
      // Decide how to handle 401 in client vs. server
      if (isBrowser()) {
        window.location.href = '/sign-in';
      } else {
        redirect('/sign-in');
      }
      // Let the caller know we triggered a redirect
      return { error: 'Unauthorized; redirecting to /sign-in...' };
    }

    let responseData = { message: 'Server did not respond' };
    try {
      responseData = await response.json();
    } catch {
      // If response body not JSON or empty
    }

    console.error(
      `API ERROR [${endpoint}] ${response.status}:`,
      responseData.message
    );

    return { error: responseData.message };
  }

  /** GET request */
  public async get<T>(
    endpoint: string,
    parameters?: Record<string, any> | null
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>('GET', endpoint, { parameters });
  }

  /** POST request */
  public async post<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>('POST', endpoint, { body, parameters });
  }

  /** PUT request */
  public async put<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>('PUT', endpoint, { body, parameters });
  }

  /** PATCH request */
  public async patch<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>('PATCH', endpoint, { body, parameters });
  }

  /** DELETE request */
  public async delete<T>(
    endpoint: string,
    parameters?: Record<string, any> | null
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>('DELETE', endpoint, { parameters });
  }
}

/** 
 * Export a single instance, or create new ones as needed 
 */
const apiService = new ApiService();
export default apiService;
