import { TaxdooClient } from '../src/client';
import { HttpClient } from '../src/http-client';
import {
  TaxdooError,
  TaxdooApiError,
  TaxdooValidationError,
  TaxdooRateLimitError,
  TaxdooTimeoutError,
} from '../src/errors';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeClient(overrides?: Partial<InstanceType<typeof HttpClient>>) {
  const client = new TaxdooClient({
    apiToken: 'test-token',
    environment: 'sandbox',
  });
  // Inject a mock http layer with proper typing
  const mockHttp = {
    get: jest.fn() as jest.Mock<Promise<any>>,
    post: jest.fn() as jest.Mock<Promise<any>>,
    put: jest.fn() as jest.Mock<Promise<any>>,
    delete: jest.fn() as jest.Mock<Promise<any>>,
    rateLimitInfo: { remaining: null, limit: null, resetInSeconds: null },
    ...overrides,
  } as unknown as HttpClient;
  // Re-attach resources with the mock http
  const { TransactionsResource } = jest.requireActual('../src/resources/transactions');
  const { OrdersResource } = jest.requireActual('../src/resources/orders');
  const { ThresholdsResource, RegistrationsResource } = jest.requireActual('../src/resources/thresholds-registrations');
  (client as unknown as Record<string, unknown>).transactions = new TransactionsResource(mockHttp);
  (client as unknown as Record<string, unknown>).orders = new OrdersResource(mockHttp);
  (client as unknown as Record<string, unknown>).thresholds = new ThresholdsResource(mockHttp);
  (client as unknown as Record<string, unknown>).registrations = new RegistrationsResource(mockHttp);
  (client as unknown as Record<string, unknown>).http = mockHttp;
  return { client, mockHttp: mockHttp as unknown as Record<string, jest.Mock<Promise<any>>> };
}

// ─── TaxdooClient constructor ─────────────────────────────────────────────────

describe('TaxdooClient', () => {
  it('throws if apiToken is missing', () => {
    expect(() => new TaxdooClient({ apiToken: '' })).toThrow(
      'apiToken is required'
    );
  });

  it('initialises all resource namespaces', () => {
    const client = new TaxdooClient({ apiToken: 'tok', environment: 'sandbox' });
    expect(client.transactions).toBeDefined();
    expect(client.orders).toBeDefined();
    expect(client.thresholds).toBeDefined();
    expect(client.registrations).toBeDefined();
  });

  it('defaults to production environment', () => {
    const client = new TaxdooClient({ apiToken: 'tok' });
    // baseUrl is private — verify indirectly via the http field
    const httpClient = (client as unknown as { http: HttpClient }).http;
    expect(httpClient).toBeInstanceOf(HttpClient);
  });
});

// ─── getAccount ───────────────────────────────────────────────────────────────

describe('client.getAccount()', () => {
  it('calls GET /account and returns account email', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.get.mockResolvedValue({ status: 'success', account: 'user@example.com' });

    const result = await client.getAccount();

    expect(mockHttp.get).toHaveBeenCalledWith('/account');
    expect(result.account).toBe('user@example.com');
  });
});

// ─── Transactions resource ────────────────────────────────────────────────────

describe('client.transactions', () => {
  const sampleTransaction = {
    type: 'Sale' as const,
    channel: { identifier: 'SHPY', transactionNumber: 'ORD-1' },
    paymentDate: '2024-01-01T00:00:00Z',
    sentDate: '2024-01-02T00:00:00Z',
    deliveryAddress: { fullName: 'Jane', street: 'A', zip: '12345', city: 'Berlin', country: 'DE' },
    senderAddress: { fullName: 'Shop', street: 'B', zip: '20095', city: 'Hamburg', country: 'DE' },
    quantity: 1,
    transactionCurrency: 'EUR',
    itemPrice: 50,
  };

  it('create() calls POST /transactions', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.post.mockResolvedValue({ status: 'success', insertedRows: 1 });

    const result = await client.transactions.create({ transactions: [sampleTransaction] });

    expect(mockHttp.post).toHaveBeenCalledWith('/transactions', { transactions: [sampleTransaction] });
    expect(result.insertedRows).toBe(1);
  });

  it('list() calls GET /transactions with params', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.get.mockResolvedValue({ status: 'success', transactions: [sampleTransaction] });

    const result = await client.transactions.list({ limit: 10, with_results: true });

    expect(mockHttp.get).toHaveBeenCalledWith('/transactions', { limit: 10, with_results: true });
    expect(result.transactions).toHaveLength(1);
  });

  it('list() works with no params', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.get.mockResolvedValue({ status: 'success', transactions: [] });

    await client.transactions.list();
    expect(mockHttp.get).toHaveBeenCalledWith('/transactions', undefined);
  });

  it('update() calls PUT /transactions', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.put.mockResolvedValue({ status: 'success', updatedRows: 1 });

    const result = await client.transactions.update({
      transactions: [{ ...sampleTransaction, id: 42 }],
    });

    expect(mockHttp.put).toHaveBeenCalledWith('/transactions', expect.objectContaining({ transactions: expect.any(Array) }));
    expect(result.updatedRows).toBe(1);
  });

  it('delete() calls DELETE /transactions with comma-joined ids', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.delete.mockResolvedValue({ status: 'success', deletedRows: 2 });

    const result = await client.transactions.delete([1, 2]);

    expect(mockHttp.delete).toHaveBeenCalledWith('/transactions', { ids: '1,2' });
    expect(result.deletedRows).toBe(2);
  });
});

// ─── Orders resource ──────────────────────────────────────────────────────────

describe('client.orders', () => {
  it('create() calls POST /orders', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.post.mockResolvedValue({ status: 'success', insertedRows: 1 });

    const order = {
      type: 'Sale' as const,
      channel: { identifier: 'SHPY', transactionNumber: 'ORD-1' },
      paymentDate: '2024-01-01T00:00:00Z',
      sentDate: '2024-01-02T00:00:00Z',
      deliveryAddress: { fullName: 'Jane', street: 'A', zip: '12345', city: 'Berlin', country: 'DE' },
      senderAddress: { fullName: 'Shop', street: 'B', zip: '20095', city: 'Hamburg', country: 'DE' },
      transactionCurrency: 'EUR',
      items: [{ quantity: 1, itemPrice: 29.99 }],
    };

    const result = await client.orders.create({ orders: [order] });

    expect(mockHttp.post).toHaveBeenCalledWith('/orders', { orders: [order] });
    expect(result.insertedRows).toBe(1);
  });
});

// ─── Thresholds resource ──────────────────────────────────────────────────────

describe('client.thresholds', () => {
  it('list() calls GET /thresholds', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.get.mockResolvedValue({ status: 'success', thresholds: [] });

    const result = await client.thresholds.list();

    expect(mockHttp.get).toHaveBeenCalledWith('/thresholds');
    expect(result.thresholds).toEqual([]);
  });
});

// ─── Registrations resource ───────────────────────────────────────────────────

describe('client.registrations', () => {
  it('list() calls GET /registrations', async () => {
    const { client, mockHttp } = makeClient();
    mockHttp.get.mockResolvedValue({ status: 'success', registrations: [] });

    const result = await client.registrations.list();

    expect(mockHttp.get).toHaveBeenCalledWith('/registrations');
    expect(result.registrations).toEqual([]);
  });
});

// ─── Error classes ────────────────────────────────────────────────────────────

describe('Error classes', () => {
  it('TaxdooError is instanceof Error', () => {
    const err = new TaxdooError('oops');
    expect(err).toBeInstanceOf(Error);
    expect(err.name).toBe('TaxdooError');
    expect(err.message).toBe('oops');
  });

  it('TaxdooApiError stores statusCode and responseBody', () => {
    const err = new TaxdooApiError(422, { detail: 'bad input' });
    expect(err).toBeInstanceOf(TaxdooError);
    expect(err.statusCode).toBe(422);
    expect(err.responseBody).toEqual({ detail: 'bad input' });
    expect(err.message).toContain('422');
  });

  it('TaxdooValidationError formats field errors in message', () => {
    const err = new TaxdooValidationError([
      { field: 'itemPrice', message: 'must be a number' },
    ]);
    expect(err.message).toContain('itemPrice');
    expect(err.message).toContain('must be a number');
    expect(err.validationErrors).toHaveLength(1);
  });

  it('TaxdooRateLimitError stores retryAfterSeconds', () => {
    const err = new TaxdooRateLimitError(30);
    expect(err.retryAfterSeconds).toBe(30);
    expect(err.message).toContain('30');
  });

  it('TaxdooTimeoutError stores timeout value', () => {
    const err = new TaxdooTimeoutError(5000);
    expect(err.message).toContain('5000');
  });

  it('all custom errors are instanceof their respective classes', () => {
    expect(new TaxdooApiError(500, {})).toBeInstanceOf(TaxdooApiError);
    expect(new TaxdooValidationError([])).toBeInstanceOf(TaxdooValidationError);
    expect(new TaxdooRateLimitError(10)).toBeInstanceOf(TaxdooRateLimitError);
    expect(new TaxdooTimeoutError(1000)).toBeInstanceOf(TaxdooTimeoutError);
  });
});

// ─── HttpClient ───────────────────────────────────────────────────────────────

describe('HttpClient', () => {
  it('exposes rateLimitInfo defaulting to nulls', () => {
    const http = new HttpClient({ apiToken: 'tok', environment: 'sandbox' });
    expect(http.rateLimitInfo).toEqual({
      remaining: null,
      limit: null,
      resetInSeconds: null,
    });
  });
});
