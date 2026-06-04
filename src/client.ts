import { HttpClient } from './http-client';
import { TransactionsResource } from './resources/transactions';
import { OrdersResource } from './resources/orders';
import {
  ThresholdsResource,
  RegistrationsResource,
} from './resources/thresholds-registrations';
import type { TaxdooClientConfig, AccountResponse } from './types';

/**
 * The main Taxdoo API client.
 *
 * @example
 * import { TaxdooClient } from 'taxdoo-node';
 *
 * const client = new TaxdooClient({
 *   apiToken: process.env.TAXDOO_API_TOKEN!,
 *   environment: 'sandbox', // or 'production'
 * });
 *
 * // Verify your token
 * const { account } = await client.getAccount();
 * console.log(`Connected as: ${account}`);
 *
 * // Submit a sale
 * await client.transactions.create({
 *   transactions: [{
 *     type: 'Sale',
 *     channel: { identifier: 'SHPY', transactionNumber: 'ORDER-001' },
 *     paymentDate: '2024-06-01T10:00:00Z',
 *     sentDate: '2024-06-02T08:00:00Z',
 *     deliveryAddress: { fullName: 'Jane Doe', street: 'Musterstr. 1', zip: '10115', city: 'Berlin', country: 'DE' },
 *     senderAddress: { fullName: 'My Shop GmbH', street: 'Hauptstr. 5', zip: '20095', city: 'Hamburg', country: 'DE' },
 *     quantity: 1,
 *     description: 'Wireless Headphones',
 *     transactionCurrency: 'EUR',
 *     itemPrice: 89.99,
 *   }]
 * });
 */
export class TaxdooClient {
  private readonly http: HttpClient;

  /** Submit, retrieve, update, and delete transactions */
  public readonly transactions: TransactionsResource;

  /** Submit multi-item orders */
  public readonly orders: OrdersResource;

  /** Monitor EU distance-selling thresholds */
  public readonly thresholds: ThresholdsResource;

  /** Check VAT registration status per country */
  public readonly registrations: RegistrationsResource;

  constructor(config: TaxdooClientConfig) {
    if (!config.apiToken) {
      throw new Error('TaxdooClient: apiToken is required.');
    }
    this.http = new HttpClient(config);
    this.transactions = new TransactionsResource(this.http);
    this.orders = new OrdersResource(this.http);
    this.thresholds = new ThresholdsResource(this.http);
    this.registrations = new RegistrationsResource(this.http);
  }

  /**
   * Verify your API token and retrieve the account email.
   * Good first call to confirm credentials are working.
   */
  getAccount(): Promise<AccountResponse> {
    return this.http.get<AccountResponse>('/account');
  }

  /**
   * Exposes current rate limit status from the last API response.
   * `null` values mean no request has been made yet.
   */
  get rateLimitInfo() {
    return this.http.rateLimitInfo;
  }
}
