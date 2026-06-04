import type { HttpClient } from '../http-client';
import type {
  PostOrdersRequest,
  PostOrdersResponse,
} from '../types';

export class OrdersResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Submit orders using the order/orderItem hierarchy.
   * Supports both sales and refunds.
   * Prefer this over `transactions.create()` when each order has multiple line items.
   *
   * @example
   * await client.orders.create({
   *   orders: [{
   *     type: 'Sale',
   *     channel: { identifier: 'SHPY', transactionNumber: 'ORDER-123' },
   *     paymentDate: '2024-03-01T12:00:00Z',
   *     sentDate: '2024-03-02T08:00:00Z',
   *     deliveryAddress: { fullName: 'Jane Doe', street: '...', zip: '...', city: '...', country: 'DE' },
   *     senderAddress: { fullName: 'My Shop', street: '...', zip: '...', city: '...', country: 'DE' },
   *     transactionCurrency: 'EUR',
   *     items: [{ quantity: 1, description: 'Blue T-Shirt', itemPrice: 29.99 }],
   *   }]
   * });
   */
  create(data: PostOrdersRequest): Promise<PostOrdersResponse> {
    return this.http.post<PostOrdersResponse>('/orders', data);
  }
}
