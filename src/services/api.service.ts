/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * List of statuses considered successful.
 */
const SUCCESS_STATUSES = [200, 201, 202, 204, 206];

/**
 * Our unified type for API responses.
 */
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  status?: number;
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
    this.baseUrl = process.env.NEXT_PUBLIC_API_V2_SERVER ?? "";
  }

  /**
   * Force-set the token or fetch a new one if none is provided.
   */
  public async setAuthToken(token: string | null) {
    this.authToken = token;
  }

  public async getAuthToken() {
    return this.authToken;
  }

  /**
   * Build a query string for any provided parameters.
   */
  private buildQueryString(parameters?: Record<string, any> | null) {
    if (!parameters) return "";
    const params = new URLSearchParams();
    Object.entries(parameters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, String(value));
      }
    });
    return params.toString() ? `?${params.toString()}` : "";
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
    },
  ): Promise<ApiResponse<T>> {
    const { body, parameters } = options || {};
    const queryString = this.buildQueryString(parameters);
    const url = `${this.baseUrl}/${endpoint}${queryString}`;

    const fetchOptions: RequestInit = {
      method,
      // We are removing any CORS/credentials checks here
      headers: {
        "Content-Type": "application/json",
        Authorization: this.authToken ? this.authToken : "",
      },
    };

    // Only attach body if method supports it
    if (["POST", "PUT", "PATCH"].includes(method) && body) {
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

      return { data, status: response.status };
    } catch (error: any) {
      // Network or other unexpected errors
      return { error: error?.message || "Unknown error" };
    }
  }

  /**
   * Handle non-2XX responses, including 401 → redirect to /sign-in.
   */
  private async handleError<T>(
    response: Response,
    endpoint: string,
  ): Promise<ApiResponse<T>> {
    let responseData = { message: "Server did not respond" };
    try {
      responseData = await response.json();
    } catch {
      // If response body not JSON or empty
    }

    console.error(
      `API ERROR [${endpoint}] ${response.status}:`,
      responseData.message,
    );

    return {
      error: responseData.message ?? "Unknown error",
      status: response.status,
    };
  }

  /** GET request */
  public async get<T>(
    endpoint: string,
    parameters?: Record<string, any> | null,
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>("GET", endpoint, { parameters });
  }

  /** POST request */
  public async post<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null,
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>("POST", endpoint, { body, parameters });
  }

  /** PUT request */
  public async put<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null,
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>("PUT", endpoint, { body, parameters });
  }

  /** PATCH request */
  public async patch<T>(
    endpoint: string,
    body: any,
    parameters?: Record<string, any> | null,
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>("PATCH", endpoint, { body, parameters });
  }

  /** DELETE request */
  public async delete<T>(
    endpoint: string,
    parameters?: Record<string, any> | null,
  ): Promise<ApiResponse<T>> {
    return this.callApi<T>("DELETE", endpoint, { parameters });
  }

  /**
   * Core method to unify streaming API calls with Server-Sent Events.
   */
  public async streamApi<T>(
    method: string,
    endpoint: string,
    onMessage: (content: T) => void,
    onError: (error: string) => void,
    onComplete: () => void,
    options?: {
      body?: any;
      parameters?: Record<string, any> | null;
    },
  ): Promise<void> {
    const { body, parameters } = options || {};
    const queryString = this.buildQueryString(parameters);
    const url = `${this.baseUrl}/${endpoint}${queryString}`;

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: this.authToken ? `Bearer ${this.authToken}` : "",
        },
        ...(["POST", "PUT", "PATCH"].includes(method) &&
          body && {
            body: JSON.stringify(body),
          }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Response body is null");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          onComplete();
          break;
        }

        buffer += decoder.decode(value, { stream: true });

        // Process complete messages from the buffer
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? ""; // Keep the last incomplete line in the buffer

        for (const line of lines) {
          if (line.trim() === "") continue;

          try {
            const content = line.replace(/^data: /, "");
            if (content === "[DONE]") {
              onComplete();
              return;
            }
            try {
              const message = JSON.parse(content) as T;
              onMessage(message);
            } catch (e) {
              console.error("Error parsing SSE message:", e);
            }
          } catch (e) {
            console.error("Error parsing SSE message:", e);
          }
        }
      }
    } catch (error: any) {
      onError(error?.message || "Unknown error occurred");
    }
  }
}

/**
 * Export a single instance, or create new ones as needed
 */
const apiService = new ApiService();
export default apiService;
