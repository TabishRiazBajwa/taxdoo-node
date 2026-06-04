import type { HttpClient } from '../http-client';
import type {
  PostTransactionsRequest,
  PostTransactionsResponse,
  GetTransactionsParams,
  GetTransactionsResponse,
  PutTransactionsRequest,
  PutTransactionsResponse,
  DeleteTransactionsResponse,
  Transaction,
} from '../types';

export class TransactionsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Submit up to 1,000 transactions in a single call.
   * Only send completed orders — updating existing transactions is costly.
   *
   * @example
   * await client.transactions.create({ transactions: [{ type: 'Sale', ... }] });
   */
  create(data: PostTransactionsRequest): Promise<PostTransactionsResponse> {
    return this.http.post<PostTransactionsResponse>('/transactions', data);
  }

  /**
   * Retrieve transactions with optional filters.
   * Set `with_results: true` to include Taxdoo's VAT analysis on each row.
   *
   * @example
   * const { transactions } = await client.transactions.list({
   *   payment_date_from: '2024-01-01T00:00:00Z',
   *   with_results: true,
   *   limit: 50,
   * });
   */
  list(params?: GetTransactionsParams): Promise<GetTransactionsResponse> {
    return this.http.get<GetTransactionsResponse>(
      '/transactions',
      params as Record<string, unknown>
    );
  }

  /**
   * Update existing transactions. Requires the `id` field on each transaction.
   * All fields are overwritten — fetch the full transaction first with `list()`.
   * Use with caution on closed periods.
   */
  update(
    data: PutTransactionsRequest
  ): Promise<PutTransactionsResponse> {
    return this.http.put<PutTransactionsResponse>('/transactions', data);
  }

  /**
   * Delete transactions by their Taxdoo IDs.
   * Prefer creating refunds over deletion for normal accounting workflows.
   * Will fail if any transaction belongs to an already unlocked period.
   *
   * @param ids - Array of Taxdoo transaction IDs (from `list()`)
   */
  delete(ids: number[]): Promise<DeleteTransactionsResponse> {
    return this.http.delete<DeleteTransactionsResponse>('/transactions', {
      ids: ids.join(','),
    });
  }

  /**
   * Convenience: fetch a single transaction by its Taxdoo ID.
   * Returns undefined if not found.
   */
  async findById(id: number): Promise<Transaction | undefined> {
    const res = await this.list({ limit: 1, page: 1 });
    // NOTE: Taxdoo doesn't have a GET /transactions/:id endpoint,
    // so we filter client-side after fetching.
    return res.transactions.find((t) => t.id === id);
  }
}
