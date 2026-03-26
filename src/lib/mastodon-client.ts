/**
 * Mastodon API HTTP client wrapper with typed methods.
 */

export interface MastodonClientConfig {
  instanceUrl: string;
  accessToken: string;
}

export interface PaginationParams {
  max_id?: string;
  since_id?: string;
  min_id?: string;
  limit?: number;
}

export class MastodonApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public body: string,
  ) {
    super(`Mastodon API error ${status} ${statusText}: ${body}`);
    this.name = "MastodonApiError";
  }
}

export class MastodonClient {
  private baseUrl: string;
  private accessToken: string;

  constructor(config: MastodonClientConfig) {
    this.baseUrl = config.instanceUrl.replace(/\/+$/, "");
    this.accessToken = config.accessToken;
  }

  private headers(contentType?: string): Record<string, string> {
    const h: Record<string, string> = {
      Authorization: `Bearer ${this.accessToken}`,
    };
    if (contentType) {
      h["Content-Type"] = contentType;
    }
    return h;
  }

  private async request<T>(
    method: string,
    path: string,
    options?: {
      params?: Record<string, string | number | boolean | undefined>;
      body?: Record<string, unknown>;
      formData?: FormData;
    },
  ): Promise<T> {
    let url = `${this.baseUrl}${path}`;

    if (options?.params) {
      const searchParams = new URLSearchParams();
      for (const [key, value] of Object.entries(options.params)) {
        if (value !== undefined) {
          searchParams.set(key, String(value));
        }
      }
      const qs = searchParams.toString();
      if (qs) url += `?${qs}`;
    }

    const fetchOptions: RequestInit = {
      method,
      headers: options?.formData
        ? { Authorization: `Bearer ${this.accessToken}` }
        : this.headers("application/json"),
    };

    if (options?.body) {
      fetchOptions.body = JSON.stringify(options.body);
    } else if (options?.formData) {
      fetchOptions.body = options.formData;
    }

    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      const body = await response.text();
      throw new MastodonApiError(response.status, response.statusText, body);
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  }

  async get<T>(
    path: string,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    return this.request<T>("GET", path, { params });
  }

  async post<T>(
    path: string,
    body?: Record<string, unknown>,
    params?: Record<string, string | number | boolean | undefined>,
  ): Promise<T> {
    return this.request<T>("POST", path, { body, params });
  }

  async put<T>(
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    return this.request<T>("PUT", path, { body });
  }

  async patch<T>(
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    return this.request<T>("PATCH", path, { body });
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  async postForm<T>(path: string, formData: FormData): Promise<T> {
    return this.request<T>("POST", path, { formData });
  }

  /** Make an unauthenticated request (for OAuth flows) */
  static async unauthenticated<T>(
    instanceUrl: string,
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ): Promise<T> {
    const url = `${instanceUrl.replace(/\/+$/, "")}${path}`;
    const fetchOptions: RequestInit = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    const response = await fetch(url, fetchOptions);
    if (!response.ok) {
      const text = await response.text();
      throw new MastodonApiError(response.status, response.statusText, text);
    }
    return (await response.json()) as T;
  }
}
