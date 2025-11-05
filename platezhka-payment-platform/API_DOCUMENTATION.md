# Platezhka API Documentation

## Payment Endpoints

### Create Payment
POST /api/trpc/payment.create

Request body with idempotencyKey for exactly-once processing.

### Get Payment
GET /api/trpc/payment.get?id=pay_789

### Payment History
GET /api/trpc/payment.getHistory?accountId=acc_123&limit=50

## Invoice Endpoints

### Create Invoice
POST /api/trpc/invoice.create

For B2B invoice-based payments.

### Get Invoice
GET /api/trpc/invoice.get?id=inv_123

## Payout Endpoints

### Create Payout
POST /api/trpc/payout.create

For B2C company-to-consumer disbursements.

### Get Payout
GET /api/trpc/payout.get?id=payout_123

## Account Endpoints

### Get Account
GET /api/trpc/account.get?id=acc_123

### Get Accounts by Owner
GET /api/trpc/account.getByOwner?ownerId=user_123

## Health Check

GET /health

## Error Handling

Standard TRPC error format with codes:
- NOT_FOUND: Resource not found
- UNAUTHORIZED: Authentication required
- FORBIDDEN: Insufficient permissions
- INTERNAL_SERVER_ERROR: Server error
- BAD_REQUEST: Invalid input

## Rate Limiting

Default: 1000 requests per minute
Headers: X-RateLimit-Limit, X-RateLimit-Remaining

## Idempotency

All mutations support idempotency via idempotencyKey parameter.
Same key returns cached response within 24 hours.

## Webhooks

Subscribe to events for real-time notifications.
Supported events: payment.created, payment.cleared, invoice.paid, payout.completed, settlement.confirmed
