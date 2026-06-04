# taxdoo-node

> Unofficial TypeScript/Node.js client for the [Taxdoo](https://www.taxdoo.com) VAT compliance API.

[![npm version](https://img.shields.io/npm/v/taxdoo-node)](https://www.npmjs.com/package/taxdoo-node)
[![license](https://img.shields.io/npm/l/taxdoo-node)](LICENSE)

Taxdoo is an API-first VAT compliance platform for e-commerce businesses. This library provides a fully-typed Node.js client so you can integrate Taxdoo into your backend without hand-rolling HTTP calls.

> **Note:** This is an unofficial community client. It is not affiliated with or endorsed by Taxdoo GmbH.

---

## Features

- ✅ Full TypeScript types for all API models
- ✅ Covers all documented endpoints: transactions, orders, thresholds, registrations
- ✅ Sandbox / production switching
- ✅ Typed error classes (`TaxdooRateLimitError`, `TaxdooValidationError`, etc.)
- ✅ Rate limit header exposure
- ✅ Zero runtime dependencies

---

## Requirements

- Node.js ≥ 18
- A [Taxdoo account](https://app.taxdoo.com)

---

## Installation

```bash
npm install taxdoo-node
```

---

## Quick start

```ts
import { TaxdooClient } from 'taxdoo-node';

const client = new TaxdooClient({
  apiToken: process.env.TAXDOO_API_TOKEN!,
  environment: 'sandbox', // switch to 'production' when ready
});

// Verify your credentials
const { account } = await client.getAccount();
console.log(`Connected as: ${account}`);
```

---

## Authentication

Get your API token from the Taxdoo Dashboard under **Settings → API**.

```ts
const client = new TaxdooClient({
  apiToken: 'your-api-token',
  environment: 'production',
  timeout: 30_000, // optional, ms — default 30s
});
```

---

## Transactions

### Submit transactions

```ts
await client.transactions.create({
  transactions: [
    {
      type: 'Sale',
      channel: { identifier: 'SHPY', transactionNumber: 'ORDER-123' },
      paymentDate: '2024-06-01T10:00:00Z',
      sentDate: '2024-06-02T08:00:00Z',
      deliveryAddress: {
        fullName: 'Jane Doe',
        street: 'Musterstraße 1',
        zip: '10115',
        city: 'Berlin',
        country: 'DE',
      },
      senderAddress: {
        fullName: 'My Shop GmbH',
        street: 'Hauptstraße 5',
        zip: '20095',
        city: 'Hamburg',
        country: 'DE',
      },
      quantity: 1,
      description: 'Wireless Headphones',
      transactionCurrency: 'EUR',
      itemPrice: 89.99,
    },
  ],
});
```

### Retrieve transactions

```ts
const { transactions } = await client.transactions.list({
  payment_date_from: '2024-01-01T00:00:00Z',
  payment_date_until: '2024-12-31T23:59:59Z',
  with_results: true, // include Taxdoo's VAT analysis
  limit: 100,
  page: 1,
});
```

### Submit a refund

```ts
await client.transactions.create({
  transactions: [
    {
      type: 'Refund',
      channel: {
        identifier: 'SHPY',
        transactionNumber: 'ORDER-123', // must match the original sale
        refundNumber: 'REFUND-456',
      },
      paymentDate: '2024-06-10T10:00:00Z',
      sentDate: '2024-06-11T08:00:00Z',
      deliveryAddress: { fullName: 'Jane Doe', street: '...', zip: '10115', city: 'Berlin', country: 'DE' },
      senderAddress: { fullName: 'My Shop GmbH', street: '...', zip: '20095', city: 'Hamburg', country: 'DE' },
      quantity: 1,
      transactionCurrency: 'EUR',
      itemPrice: -89.99, // negative for refunds
    },
  ],
});
```

### Update transactions

```ts
// First fetch the transaction to get the full object + id
const { transactions } = await client.transactions.list({
  primary_platform: 'SHPY',
  primary_transaction_number: 'ORDER-123',
});

// Then update — all fields are overwritten
await client.transactions.update({
  transactions: [{ ...transactions[0], buyerVatNumber: 'DE123456789' }],
});
```

### Delete transactions

```ts
await client.transactions.delete([1001, 1002, 1003]);
```

---

## Orders

Use `orders.create()` when your data has multiple line items per order:

```ts
await client.orders.create({
  orders: [
    {
      type: 'Sale',
      channel: { identifier: 'SHPY', transactionNumber: 'ORDER-456' },
      paymentDate: '2024-06-01T10:00:00Z',
      sentDate: '2024-06-02T08:00:00Z',
      deliveryAddress: { fullName: 'John Smith', street: '...', zip: '80331', city: 'Munich', country: 'DE' },
      senderAddress: { fullName: 'My Shop GmbH', street: '...', zip: '20095', city: 'Hamburg', country: 'DE' },
      transactionCurrency: 'EUR',
      items: [
        { quantity: 2, description: 'Blue T-Shirt (M)', itemPrice: 29.99 },
        { quantity: 1, description: 'Shipping', itemPrice: 4.99 },
      ],
    },
  ],
});
```

---

## Thresholds

Monitor whether you've exceeded EU distance-selling thresholds:

```ts
const { thresholds } = await client.thresholds.list();

const exceeded = thresholds.filter((t) => t.exceeded);
if (exceeded.length > 0) {
  console.log('VAT registration required in:', exceeded.map((t) => t.country));
}
```

---

## Registrations

Check your VAT registration status per country:

```ts
const { registrations } = await client.registrations.list();
registrations.forEach((r) => {
  console.log(`${r.country}: ${r.status} — ${r.vatNumber ?? 'no VAT number'}`);
});
```

---

## Error handling

All errors extend `TaxdooError`. Use `instanceof` to handle specific cases:

```ts
import {
  TaxdooRateLimitError,
  TaxdooValidationError,
  TaxdooApiError,
  TaxdooTimeoutError,
} from 'taxdoo-node';

try {
  await client.transactions.create({ transactions: [...] });
} catch (err) {
  if (err instanceof TaxdooRateLimitError) {
    console.log(`Rate limited. Retry after ${err.retryAfterSeconds}s`);
  } else if (err instanceof TaxdooValidationError) {
    console.error('Validation failed:', err.validationErrors);
  } else if (err instanceof TaxdooApiError) {
    console.error(`API error ${err.statusCode}:`, err.responseBody);
  } else if (err instanceof TaxdooTimeoutError) {
    console.error('Request timed out');
  } else {
    throw err;
  }
}
```

---

## Rate limits

After each API call, the client exposes rate limit info from the response headers:

```ts
await client.thresholds.list();
console.log(client.rateLimitInfo);
// { remaining: 18, limit: 20, resetInSeconds: 42 }
```

---

## Platform identifiers

Common values for the `identifier` field in `Platform` objects:

| Identifier | Platform          |
|------------|-------------------|
| `AFN`      | Amazon FBA        |
| `MFN`      | Amazon MFN        |
| `EBY`      | eBay              |
| `SHPY`     | Shopify           |
| `WOOCOM`   | WooCommerce       |
| `PLTY`     | Plentymarkets     |
| `KDLND`    | Kaufland          |
| `ZLDND`    | Zalando           |

---

## License

MIT © Tabish Riaz

---

## Contributing

Issues and PRs are welcome. Please open an issue before submitting large changes.
