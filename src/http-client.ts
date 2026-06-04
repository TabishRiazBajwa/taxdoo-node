import https from 'https';
import http from 'http';
import { URL } from 'url';
import type { TaxdooClientConfig, TaxdooEnvironment, SimpleResponse } from './types';
import {
  TaxdooApiError,
  TaxdooRateLimitError,
  TaxdooTimeoutError,
  TaxdooValidationError,
} from './errors';

const ENDPOINTS: Record<TaxdooEnvironment, string> = {
  production: 'https://api.taxdoo.com',
  sandbox: 'https://sandbox-api.taxdoo.com',
};

const DEFAULT_TIMEOUT_MS = 30_000;

interface RateLimitInfo {
  remaining: number | null;
  limit: number | null;
  resetInSeconds: number | null;
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly apiToken: string;
  private readonly timeout: number;
  public rateLimitInfo: RateLimitInfo = {
    remaining: null,
    limit: null,
    resetInSeconds: null,
  };

  constructor(config: TaxdooClientConfig) {
    this.baseUrl = ENDPOINTS[config.environment ?? 'production'];
    this.apiToken = config.apiToken;
    this.timeout = config.timeout ?? DEFAULT_TIMEOUT_MS;
  }

  private buildUrl(path: string, params?: Record<string, unknown>): string {
    const url = new URL(path, this.baseUrl);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }
    return url.toString();
  }

  private parseRateLimitHeaders(headers: http.IncomingHttpHeaders): void {
    const remaining = headers['x-ratelimit-remaining'];
    const limit = headers['x-ratelimit-limit'];
    const reset = headers['x-ratelimit-reset'];

    this.rateLimitInfo = {
      remaining: remaining != null ? parseInt(String(remaining), 10) : null,
      limit: limit != null ? parseInt(String(limit), 10) : null,
      resetInSeconds: reset != null ? parseInt(String(reset), 10) : null,
    };
  }

  request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    options: { params?: Record<string, unknown>; body?: unknown } = {}
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const urlString = this.buildUrl(path, options.params);
      const url = new URL(urlString);
      const bodyString = options.body ? JSON.stringify(options.body) : undefined;

      const requestOptions: https.RequestOptions = {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method,
        headers: {
          AuthToken: this.apiToken,
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(bodyString
            ? { 'Content-Length': Buffer.byteLength(bodyString) }
            : {}),
        },
      };

      const transport = url.protocol === 'https:' ? https : http;

      const req = transport.request(requestOptions, (res) => {
        this.parseRateLimitHeaders(res.headers);

        let data = '';
        res.on('data', (chunk: Buffer) => {
          data += chunk.toString();
        });

        res.on('end', () => {
          // Rate limit exceeded
          if (res.statusCode === 429) {
            const retryAfter = parseInt(
              String(res.headers['retry-after'] ?? '60'),
              10
            );
            return reject(new TaxdooRateLimitError(retryAfter));
          }

          let parsed: unknown;
          try {
            parsed = JSON.parse(data);
          } catch {
            return reject(
              new TaxdooApiError(res.statusCode ?? 0, data)
            );
          }

          if (
            res.statusCode !== undefined &&
            (res.statusCode < 200 || res.statusCode >= 300)
          ) {
            return reject(new TaxdooApiError(res.statusCode, parsed));
          }

          // Surface API-level validation errors
          const asResponse = parsed as SimpleResponse;
          if (
            asResponse.status === 'error' &&
            Array.isArray(asResponse.errors) &&
            asResponse.errors.length > 0
          ) {
            return reject(new TaxdooValidationError(asResponse.errors));
          }

          resolve(parsed as T);
        });
      });

      req.setTimeout(this.timeout, () => {
        req.destroy();
        reject(new TaxdooTimeoutError(this.timeout));
      });

      req.on('error', reject);

      if (bodyString) {
        req.write(bodyString);
      }
      req.end();
    });
  }

  get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    return this.request<T>('GET', path, { params });
  }

  post<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('POST', path, { body });
  }

  put<T>(path: string, body?: unknown): Promise<T> {
    return this.request<T>('PUT', path, { body });
  }

  delete<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    return this.request<T>('DELETE', path, { params });
  }
}
