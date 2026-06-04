// ─── Core response wrapper ────────────────────────────────────────────────────

export interface SimpleResponse {
  status: 'success' | 'error';
  warnings?: string[];
  errors?: ValidationError[];
}

export interface ValidationError {
  field: string;
  message: string;
}

// ─── Shared models ────────────────────────────────────────────────────────────

export type TransactionType = 'Sale' | 'Refund';

export interface Address {
  fullName: string;
  street: string;
  zip: string;
  city: string;
  /** ISO 3166-1 alpha-2 country code, e.g. "DE" */
  country: string;
  state?: string;
}

/**
 * Identifies where a transaction originated.
 * Known platform abbreviations: AFN/MFN (Amazon FBA/MFN), EBY (eBay),
 * PLTY (Plentymarkets), SHPY (Shopify), WOOCOM (WooCommerce)
 */
export interface Platform {
  /** Platform abbreviation, max 10 chars */
  identifier: string;
  transactionNumber: string;
  itemNumber?: string;
  itemPosition?: string;
  /** Required when inserting refunds to match the original sale */
  refundNumber?: string;
}

// ─── Transaction ─────────────────────────────────────────────────────────────

export interface Transaction {
  /** Set by Taxdoo on retrieval */
  id?: number;
  type: TransactionType;
  /** The sales channel (e.g. Amazon, eBay). Always required. */
  channel: Platform;
  /** The data source (e.g. ERP). If omitted, channel is used for deduplication. */
  source?: Platform;
  /** ISO 8601 date-time, e.g. "2024-01-15T10:30:00Z" */
  paymentDate: string;
  sentDate: string;
  deliveryAddress: Address;
  billingAddress?: Address;
  senderAddress: Address;
  quantity: number;
  productIdentifier?: string;
  description?: string;
  /** ISO 4217 currency code, e.g. "EUR" */
  transactionCurrency: string;
  /** Gross item price. Negative for refunds. */
  itemPrice: number;
  /** Gross shipping price. Negative for refunds. */
  shipping?: number;
  /** Discount amount. Negative to reduce sale price; positive to reduce refund. */
  discount?: number;
  /** VAT number — triggers B2B treatment when valid */
  buyerVatNumber?: string;
  /** Populated when fetching with with_results=true */
  results?: TransactionResult;
  isValid?: boolean;
}

export interface TransactionResult {
  countryOfTaxation?: string;
  vatRate?: number;
  vatAmount?: number;
  netAmount?: number;
}

// ─── Order / Order Item ───────────────────────────────────────────────────────

export interface OrderItem {
  quantity: number;
  productIdentifier?: string;
  description?: string;
  itemPrice: number;
  shipping?: number;
  discount?: number;
}

export interface Order {
  type: TransactionType;
  channel: Platform;
  source?: Platform;
  paymentDate: string;
  sentDate: string;
  deliveryAddress: Address;
  billingAddress?: Address;
  senderAddress: Address;
  transactionCurrency: string;
  buyerVatNumber?: string;
  items: OrderItem[];
}

// ─── Thresholds ───────────────────────────────────────────────────────────────

export interface Threshold {
  country: string;
  year: number;
  /** Net sales amount toward the threshold */
  netSales: number;
  /** The applicable threshold limit for this country */
  thresholdLimit: number;
  currency: string;
  exceeded: boolean;
}

// ─── Registrations ───────────────────────────────────────────────────────────

export interface Registration {
  country: string;
  vatNumber?: string;
  registeredAt?: string;
  status: string;
}

// ─── Account ──────────────────────────────────────────────────────────────────

export interface AccountResponse extends SimpleResponse {
  account: string;
}

// ─── Request / Response shapes ────────────────────────────────────────────────

export interface PostTransactionsRequest {
  transactions: Transaction[];
}

export interface PostTransactionsResponse extends SimpleResponse {
  insertedRows: number;
}

export interface PutTransactionsRequest {
  transactions: Array<Transaction & { id: number }>;
}

export interface PutTransactionsResponse extends SimpleResponse {
  updatedRows: number;
}

export interface GetTransactionsParams {
  primary_platform?: string;
  primary_transaction_number?: string;
  primary_refund_number?: string;
  secondary_platform?: string;
  secondary_transaction_number?: string;
  secondary_refund_number?: string;
  payment_date_from?: string;
  payment_date_until?: string;
  sent_date_from?: string;
  sent_date_until?: string;
  inserted_from?: string;
  inserted_until?: string;
  calculated_from?: string;
  calculated_until?: string;
  type?: TransactionType;
  /** Format: YYYY-MM. Requires with_results=true. */
  period?: string;
  with_results?: boolean;
  valid?: boolean;
  /** 1–100 */
  limit?: number;
  /** 1–1000 */
  page?: number;
}

export interface GetTransactionsResponse extends SimpleResponse {
  transactions: Transaction[];
}

export interface DeleteTransactionsResponse extends SimpleResponse {
  deletedRows: number;
}

export interface PostOrdersRequest {
  orders: Order[];
}

export interface PostOrdersResponse extends SimpleResponse {
  insertedRows: number;
}

export interface GetThresholdsResponse extends SimpleResponse {
  thresholds: Threshold[];
}

export interface GetRegistrationsResponse extends SimpleResponse {
  registrations: Registration[];
}

// ─── Client config ────────────────────────────────────────────────────────────

export type TaxdooEnvironment = 'production' | 'sandbox';

export interface TaxdooClientConfig {
  apiToken: string;
  environment?: TaxdooEnvironment;
  /** Request timeout in milliseconds. Defaults to 30000. */
  timeout?: number;
}
