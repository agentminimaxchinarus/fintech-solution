CREATE TABLE `accounts` (
	`id` varchar(64) NOT NULL,
	`owner_type` enum('USER','COMPANY') NOT NULL,
	`owner_id` varchar(64) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`available` decimal(20,8) NOT NULL DEFAULT '0',
	`reserved` decimal(20,8) NOT NULL DEFAULT '0',
	`account_status` enum('ACTIVE','FROZEN','CLOSED') NOT NULL DEFAULT 'ACTIVE',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `aml_cases` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`case_type` varchar(50) NOT NULL,
	`risk_score` int NOT NULL,
	`status` enum('OPEN','UNDER_REVIEW','APPROVED','REJECTED') NOT NULL DEFAULT 'OPEN',
	`notes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`resolved_at` timestamp,
	CONSTRAINT `aml_cases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` varchar(64) NOT NULL,
	`admin_id` varchar(64) NOT NULL,
	`action` varchar(100) NOT NULL,
	`resource_type` varchar(50) NOT NULL,
	`resource_id` varchar(64) NOT NULL,
	`changes` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `card_tokens` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`token` varchar(256) NOT NULL,
	`brand` varchar(50) NOT NULL,
	`last4` varchar(4) NOT NULL,
	`expiry_month` int NOT NULL,
	`expiry_year` int NOT NULL,
	`holder_hash` varchar(256) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `card_tokens_id` PRIMARY KEY(`id`),
	CONSTRAINT `card_token_unique` UNIQUE(`token`)
);
--> statement-breakpoint
CREATE TABLE `companies` (
	`id` varchar(64) NOT NULL,
	`legal_name` varchar(256) NOT NULL,
	`bin_iin` varchar(50) NOT NULL,
	`jurisdiction` varchar(10) NOT NULL,
	`kyb_status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
	`risk_tier` enum('LOW','MEDIUM','HIGH','BLOCKED') NOT NULL DEFAULT 'MEDIUM',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `companies_id` PRIMARY KEY(`id`),
	CONSTRAINT `company_bin_unique` UNIQUE(`bin_iin`)
);
--> statement-breakpoint
CREATE TABLE `devices` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`platform` enum('IOS','ANDROID','WEB') NOT NULL,
	`biometric_enrolled` boolean NOT NULL DEFAULT false,
	`attestation` text,
	`push_token` varchar(512),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `devices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exchange_rates` (
	`id` varchar(64) NOT NULL,
	`from_currency` varchar(3) NOT NULL,
	`to_currency` varchar(3) NOT NULL,
	`rate` decimal(20,8) NOT NULL,
	`source` varchar(50) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `exchange_rates_id` PRIMARY KEY(`id`),
	CONSTRAINT `exchange_rate_pair_unique` UNIQUE(`from_currency`,`to_currency`)
);
--> statement-breakpoint
CREATE TABLE `fraud_alerts` (
	`id` varchar(64) NOT NULL,
	`payment_id` varchar(64) NOT NULL,
	`risk_score` int NOT NULL,
	`reason` text NOT NULL,
	`action` enum('ALLOW','REVIEW','DENY') NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fraud_alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `idempotency_keys` (
	`key` varchar(256) NOT NULL,
	`scope` varchar(100) NOT NULL,
	`request_hash` varchar(256) NOT NULL,
	`response_json` text NOT NULL,
	`expires_at` timestamp NOT NULL,
	`status` enum('PROCESSING','SUCCEEDED','FAILED') NOT NULL DEFAULT 'PROCESSING',
	CONSTRAINT `idempotency_keys_key` PRIMARY KEY(`key`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` varchar(64) NOT NULL,
	`seller_company_id` varchar(64) NOT NULL,
	`buyer_company_id` varchar(64) NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`due_date` timestamp NOT NULL,
	`status` enum('DRAFT','SENT','PAID','OVERDUE','CANCELLED') NOT NULL DEFAULT 'DRAFT',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `kyc_profiles` (
	`id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`document_type` varchar(50) NOT NULL,
	`document_number` varchar(100) NOT NULL,
	`verification_status` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
	`verification_date` timestamp,
	`expiry_date` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `kyc_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `kyc_doc_unique` UNIQUE(`document_type`,`document_number`)
);
--> statement-breakpoint
CREATE TABLE `ledger_entries` (
	`id` varchar(64) NOT NULL,
	`payment_id` varchar(64) NOT NULL,
	`account_id` varchar(64) NOT NULL,
	`debit` decimal(20,8) NOT NULL DEFAULT '0',
	`credit` decimal(20,8) NOT NULL DEFAULT '0',
	`currency` varchar(3) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ledger_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `outbox_events` (
	`id` varchar(64) NOT NULL,
	`event_type` varchar(100) NOT NULL,
	`payload` text NOT NULL,
	`processed` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`processed_at` timestamp,
	CONSTRAINT `outbox_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `payments` (
	`id` varchar(64) NOT NULL,
	`idempotency_key` varchar(256) NOT NULL,
	`from_account_id` varchar(64) NOT NULL,
	`to_account_id` varchar(64) NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`type` enum('P2P','B2B','B2C','CARD','CRYPTO','OFFLINE') NOT NULL,
	`state` enum('PENDING','CLEARED','FAILED','REVERSED') NOT NULL DEFAULT 'PENDING',
	`purpose` text,
	`metadata` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`cleared_at` timestamp,
	CONSTRAINT `payments_id` PRIMARY KEY(`id`),
	CONSTRAINT `payment_idempotency_unique` UNIQUE(`idempotency_key`)
);
--> statement-breakpoint
CREATE TABLE `payouts` (
	`id` varchar(64) NOT NULL,
	`company_id` varchar(64) NOT NULL,
	`user_id` varchar(64) NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`state` enum('PENDING','PROCESSING','COMPLETED','FAILED') NOT NULL DEFAULT 'PENDING',
	`scheduled_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `payouts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settlement_batch_items` (
	`id` varchar(64) NOT NULL,
	`batch_id` varchar(64) NOT NULL,
	`payment_id` varchar(64) NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `settlement_batch_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `settlement_batches` (
	`id` varchar(64) NOT NULL,
	`channel` enum('RTGS','ACH','SWIFT','H2H') NOT NULL,
	`currency` varchar(3) NOT NULL,
	`state` enum('FORMED','SENT','CONFIRMED','SETTLED','FAILED') NOT NULL DEFAULT 'FORMED',
	`total_amount` decimal(20,8) NOT NULL,
	`item_count` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`sent_at` timestamp,
	`settled_at` timestamp,
	CONSTRAINT `settlement_batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` varchar(64) NOT NULL,
	`company_id` varchar(64) NOT NULL,
	`plan_id` varchar(64) NOT NULL,
	`amount` decimal(20,8) NOT NULL,
	`currency` varchar(3) NOT NULL,
	`status` enum('ACTIVE','PAUSED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
	`next_billing_date` timestamp NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(64) NOT NULL,
	`phone` varchar(20) NOT NULL,
	`email` varchar(320),
	`name` text,
	`kyc_level` enum('NONE','BASIC','FULL','ENHANCED') NOT NULL DEFAULT 'NONE',
	`risk_tier` enum('LOW','MEDIUM','HIGH','BLOCKED') NOT NULL DEFAULT 'MEDIUM',
	`status` enum('ACTIVE','SUSPENDED','BLOCKED','DELETED') NOT NULL DEFAULT 'ACTIVE',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_events` (
	`id` varchar(64) NOT NULL,
	`subscription_id` varchar(64) NOT NULL,
	`event_type` varchar(100) NOT NULL,
	`payload` text NOT NULL,
	`status` enum('PENDING','DELIVERED','FAILED') NOT NULL DEFAULT 'PENDING',
	`retries` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `webhook_subscriptions` (
	`id` varchar(64) NOT NULL,
	`url` varchar(512) NOT NULL,
	`secret` varchar(256) NOT NULL,
	`events` text NOT NULL,
	`status` enum('ACTIVE','INACTIVE') NOT NULL DEFAULT 'ACTIVE',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `webhook_subscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `account_owner_idx` ON `accounts` (`owner_id`);--> statement-breakpoint
CREATE INDEX `account_currency_idx` ON `accounts` (`currency`);--> statement-breakpoint
CREATE INDEX `aml_user_idx` ON `aml_cases` (`user_id`);--> statement-breakpoint
CREATE INDEX `aml_status_idx` ON `aml_cases` (`status`);--> statement-breakpoint
CREATE INDEX `audit_admin_idx` ON `audit_logs` (`admin_id`);--> statement-breakpoint
CREATE INDEX `audit_resource_idx` ON `audit_logs` (`resource_type`,`resource_id`);--> statement-breakpoint
CREATE INDEX `card_user_idx` ON `card_tokens` (`user_id`);--> statement-breakpoint
CREATE INDEX `device_user_idx` ON `devices` (`user_id`);--> statement-breakpoint
CREATE INDEX `fraud_payment_idx` ON `fraud_alerts` (`payment_id`);--> statement-breakpoint
CREATE INDEX `idempotency_scope_idx` ON `idempotency_keys` (`scope`);--> statement-breakpoint
CREATE INDEX `idempotency_expires_idx` ON `idempotency_keys` (`expires_at`);--> statement-breakpoint
CREATE INDEX `invoice_seller_idx` ON `invoices` (`seller_company_id`);--> statement-breakpoint
CREATE INDEX `invoice_buyer_idx` ON `invoices` (`buyer_company_id`);--> statement-breakpoint
CREATE INDEX `kyc_user_idx` ON `kyc_profiles` (`user_id`);--> statement-breakpoint
CREATE INDEX `ledger_payment_idx` ON `ledger_entries` (`payment_id`);--> statement-breakpoint
CREATE INDEX `ledger_account_idx` ON `ledger_entries` (`account_id`);--> statement-breakpoint
CREATE INDEX `outbox_processed_idx` ON `outbox_events` (`processed`);--> statement-breakpoint
CREATE INDEX `payment_from_idx` ON `payments` (`from_account_id`);--> statement-breakpoint
CREATE INDEX `payment_to_idx` ON `payments` (`to_account_id`);--> statement-breakpoint
CREATE INDEX `payment_state_idx` ON `payments` (`state`);--> statement-breakpoint
CREATE INDEX `payout_company_idx` ON `payouts` (`company_id`);--> statement-breakpoint
CREATE INDEX `payout_user_idx` ON `payouts` (`user_id`);--> statement-breakpoint
CREATE INDEX `batch_item_batch_idx` ON `settlement_batch_items` (`batch_id`);--> statement-breakpoint
CREATE INDEX `batch_channel_idx` ON `settlement_batches` (`channel`);--> statement-breakpoint
CREATE INDEX `batch_state_idx` ON `settlement_batches` (`state`);--> statement-breakpoint
CREATE INDEX `subscription_company_idx` ON `subscriptions` (`company_id`);--> statement-breakpoint
CREATE INDEX `phone_idx` ON `users` (`phone`);--> statement-breakpoint
CREATE INDEX `email_idx` ON `users` (`email`);--> statement-breakpoint
CREATE INDEX `webhook_event_sub_idx` ON `webhook_events` (`subscription_id`);--> statement-breakpoint
CREATE INDEX `webhook_event_status_idx` ON `webhook_events` (`status`);