import type { HttpClient } from '../http-client';
import type {
  GetThresholdsResponse,
  GetRegistrationsResponse,
} from '../types';

export class ThresholdsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Retrieve your current EU distance-selling threshold status per country.
   * Note: returns empty results in sandbox — analysis only runs in production.
   *
   * @example
   * const { thresholds } = await client.thresholds.list();
   * const exceeded = thresholds.filter(t => t.exceeded);
   */
  list(): Promise<GetThresholdsResponse> {
    return this.http.get<GetThresholdsResponse>('/thresholds');
  }
}

export class RegistrationsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Retrieve your VAT registration status across EU countries.
   * Note: returns empty results in sandbox.
   *
   * @example
   * const { registrations } = await client.registrations.list();
   */
  list(): Promise<GetRegistrationsResponse> {
    return this.http.get<GetRegistrationsResponse>('/registrations');
  }
}
