# Servify

Servify is a verified service-operations network for households and businesses in Uzbekistan. It combines a consumer marketplace with a B2B workforce desk: customers can book trusted specialists, while hotels, restaurants, offices, and property managers can request scheduled staff or urgent replacements through one dashboard or API.

**Live product demo:** [servify.uz](https://servify.uz)

**PTA category:** Other — ServiceTech / Workforce Marketplace

## Why it exists

Service work is often coordinated through informal chats and phone calls. That creates recurring problems: uncertain identity and skill quality, undocumented agreements, fragmented payments, no service history, and no reliable fallback when a worker cancels.

Servify turns that workflow into a documented service record. The product is designed around three connected modes:

- **B2C:** households discover, compare, and book verified professionals.
- **P2P supply:** independent specialists build a portable profile with identity, credentials, completed work, ratings, and payout history.
- **B2B:** organizations order shifts or work orders, manage approved rosters, monitor SLA performance, and escalate unfilled demand to the wider Servify network.

The same network can support cleaners, electricians, plumbers, furniture makers and installers, appliance technicians, nannies, caregivers, tutors, beauty professionals, drivers, event staff, kitchen staff, and other credential-sensitive services.

## What this prototype demonstrates

- A polished multilingual-ready marketplace experience for household services.
- A hotel operations command center with demand, work orders, workforce sources, SLA status, and billing visibility.
- A simulated cancellation and replacement flow that fills an urgent shift in 11 minutes.
- A three-level fulfillment waterfall: the customer's own roster, preferred Servify partners, then the verified network.
- Trust infrastructure covering identity, credentials, agreements, service records, incident handling, and auditable completion.
- An API/webhook surface for organizations that want to order and track services from their own software.

The live experience is a product POC. Transactions, external integrations, identity checks, payments, and notifications are clearly simulated; it makes no real third-party calls.

## Business model

Servify can earn from several reinforcing revenue streams:

1. A marketplace commission on completed consumer jobs.
2. B2B subscriptions for dashboards, permissions, reporting, roster management, and integrations.
3. A fulfillment fee or margin on business shifts and managed-service contracts.
4. API usage plans for high-volume platforms and property operators.
5. Optional verification, insurance, training, and accelerated-payout services for providers.

The wedge is operational reliability for hospitality and property management, where a missed shift or unresolved maintenance request has an immediate cost. Consumer demand then improves worker utilization, while the verified supply network gives business customers better coverage.

## Architecture

This repository is an evaluator-facing, source-available slice of the Servify monorepo:

```text
apps/web         TanStack Start web application and Cloudflare deployment
packages/ui      Shared shadcn-style components and Servify design tokens
packages/api     Typed service-domain routers and business logic
packages/auth    Authentication boundary
packages/db      Drizzle schemas and migrations
packages/env     Validated environment contracts
packages/config  Shared TypeScript configuration
docs/pta         Publication boundary and PTA notes
```

The stack uses TypeScript, React, TanStack Start/Router, Tailwind CSS, Base UI, tRPC, Hono, Drizzle, PostgreSQL, Better Auth, Bun, and Turborepo. The structure and shared packages follow the production conventions used across our applications while keeping the demo independently reviewable.

## Run locally

Requirements: Bun 1.3+.

```bash
git clone https://github.com/asobirov/servify-pta.git
cd servify-pta
cp .env.example .env
bun install --frozen-lockfile
bun run dev:web
```

Open [localhost:3001](http://localhost:3001). The public product routes do not require external credentials.

Useful checks:

```bash
bun test apps/web/src/lib/demo-domain.test.ts
bun run check-types
bun run build
bun run build:cloudflare
```

## Public-source boundary

This repository contains only the code needed to evaluate the product, its UX, selected domain logic, and technical architecture. Production credentials, infrastructure state, customer/provider data, private deployment code, and native/server applications are excluded. See [the export manifest](docs/pta/public-export-manifest.md) for the exact boundary.

Source available for President Tech Award evaluation. All rights reserved.
