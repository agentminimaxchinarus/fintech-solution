# Platezhka Architecture

## System Overview

Platezhka is a microservices architecture for payment processing.

### API Gateway Layer
- Express.js with OAuth2/JWT
- Rate limiting and WAF
- Request tracing

### Transaction Layer
- ICE Module: <100ms instant clear
- Wallets: Multi-currency management
- Ledger: Double-entry bookkeeping
- Outbox: Guaranteed delivery

### Compliance Layer
- AML/KYB verification
- Fraud detection
- Risk scoring
- Audit logging

### Settlement Layer
- Settlement Hub
- Multi-Bank Router
- Acquiring Gateway
- Crypto Gateway (optional)

### Data Layer
- MySQL with replication
- Redis caching
- Kafka events
- Elasticsearch logs

## Database Schema

20 core tables for identity, transactions, settlement, delivery, compliance, and security.

## Performance

- 2,000+ TPS
- p95 < 300ms
- 99.9% uptime
- RTO < 15 min
