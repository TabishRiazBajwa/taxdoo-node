export { TaxdooClient } from './client';

// Types
export type {
  TaxdooClientConfig,
  TaxdooEnvironment,
  Transaction,
  TransactionType,
  Order,
  OrderItem,
  Address,
  Platform,
  Threshold,
  Registration,
  SimpleResponse,
  ValidationError,
  PostTransactionsRequest,
  PostTransactionsResponse,
  GetTransactionsParams,
  GetTransactionsResponse,
  PutTransactionsRequest,
  PutTransactionsResponse,
  DeleteTransactionsResponse,
  PostOrdersRequest,
  PostOrdersResponse,
  GetThresholdsResponse,
  GetRegistrationsResponse,
  AccountResponse,
} from './types';

// Errors — exported so callers can do `instanceof TaxdooRateLimitError`
export {
  TaxdooError,
  TaxdooApiError,
  TaxdooValidationError,
  TaxdooRateLimitError,
  TaxdooTimeoutError,
} from './errors';
