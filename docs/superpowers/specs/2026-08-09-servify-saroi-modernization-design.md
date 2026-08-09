# Servify Saroi-aligned modernization design

**Date:** 2026-08-09

**Status:** Approved for implementation

**Repositories:** `servify`, `estate-management`, `poc-servify`

## Objective

Modernize the real Servify codebase using the strongest reusable architecture and UI conventions from Saroi, replace Servify's starter web application with a credible public product at `servify.uz`, and publish a safe evaluator-facing `asobirov/servify-pta` repository.

The deadline prioritizes a buildable, reviewable product over a risky protocol rewrite.

## Existing state and constraints

- Servify has a substantive B2C/P2P domain: agencies, providers, legal and verification statuses, localized services, availability, bookings, and lifecycle operations.
- Servify's native app and Hono/tRPC/Postgres backend remain the system of record.
- Servify's web app is largely the original starter and does not explain the product.
- Twelve pre-existing modified files belong to the user. They must be preserved and must not be swept into unrelated commits.
- The root build is currently blocked by the modified PostHog native adapter importing `react-native` without a declared/resolvable package dependency.
- `servify.uz` and `www.servify.uz` currently reach a missing Vercel deployment.
- The public application may use deterministic fixtures, but simulated integrations and transactions must be labeled.
- HeroUI Pro code and assets must not enter the public PTA repository because they require a private license token.

## Chosen approach

Use architecture convergence without replacing the working application protocol.

Port Saroi's shared UI, configuration, environment-validation, responsive-shell, typography, theme-token, accessibility, testing, and deployment idioms. Keep Servify's Hono/tRPC API and existing Drizzle domain. Introduce adapter boundaries that let the public award experience use deterministic fixtures now and the live API later.

Rejected approaches:

1. A full Fastify/oRPC migration is too broad for the deadline and would break native API consumers without improving the submission.
2. Deploying only the existing PTA POC would leave the real Servify repository visibly stale and would not satisfy the requested modernization.

## Monorepo architecture

Create or normalize these workspace boundaries:

- `packages/ui`: open, shared web primitives, design tokens, utilities, and global styles under `@servify/ui`.
- `packages/config`: shared TypeScript and repository configuration under `@servify/config`; existing TypeScript settings may be adapted rather than blindly copied.
- `packages/env`: typed environment schemas for web, server, and native under `@servify/env`.
- `packages/api`, `packages/auth`, `packages/db`, `packages/i18n`, and `packages/validators`: retain their Servify domain and tRPC contracts.
- `apps/web`: public/product web surface and future authenticated workspace.
- `apps/native`: existing consumer/provider mobile application; only safe UI/token conventions are aligned in this pass.
- `apps/server`: existing Hono/tRPC server.

Workspace dependencies must be explicit. Package scripts own task logic; root scripts delegate with `turbo run`. File-producing tasks declare outputs. Environment inputs are scoped to consuming packages rather than implicitly shared.

## UI system

The visual system follows Saroi's successful conventions without copying its real-estate identity:

- Golos Text for interface text and Spectral for selective display typography.
- One Servify token source for light/dark colors, surfaces, status colors, radii, form fields, and focus states.
- Shared accessible primitives through `@servify/ui`.
- App-specific composite components remain in `apps/web`.
- Responsive header and mobile bottom navigation follow Saroi's app-shell model.
- Reduced-motion support, semantic controls, visible focus, safe-area handling, and no unconditional production devtools.
- HeroUI Pro is excluded. Open shadcn/Base UI primitives and existing open dependencies are sufficient.

The primary accent remains Servify green rather than Saroi cobalt.

## Web product

The web application replaces the starter with one coherent Servify product.

### Public landing

- Explain Servify as a verified service-operations network.
- Offer household outcomes and business operations as equal entry points.
- Show verified providers, service categories, trust evidence, and the operating network.
- Link to the working application journey rather than a separate marketing-only dead end.

### Household journey

- Browse services and providers.
- Inspect category-specific eligibility and trust evidence.
- Create a documented service request.
- Demonstrate booking, completion evidence, warranty/resolution, and verified work history.

### Business journey

- Model shifts, crews, recurring coverage, and scoped work orders.
- Demonstrate dashboard and simulated API ordering.
- Use the fulfillment waterfall: own roster, preferred partner agency, Servify network.
- Show coverage gaps, legal-capacity checks, attendance, cancellation replacement, audit evidence, SLA, invoice, and payouts.
- Use the synthetic hotel-conference scenario from the approved PTA POC.

### Data adapter

UI components consume a typed product adapter rather than importing fixtures directly. The award adapter returns deterministic synthetic records and never makes external calls. A future live adapter can bind the same views to tRPC without redesigning the UI.

## Backend and native boundaries

This pass does not rewrite Hono/tRPC as Fastify/oRPC and does not add production B2B database migrations.

The existing native and API work is preserved. Safe fixes may be made when necessary to restore build behavior or align shared package imports. The PostHog dependency/build blocker is in scope. Pre-existing native type errors are fixed only when directly affected or when the repair is small and isolated; otherwise they are recorded accurately.

## Error and truth handling

- The demo must visibly identify synthetic data and simulated integrations.
- Missing or expired proof returns a blocked or review-required state; it never fabricates eligibility.
- Coverage gaps remain visible rather than inventing workers.
- External writes, payments, notifications, identity checks, and government checks are not claimed unless actually connected.
- UI failures receive accessible error states and retry paths where applicable.

## Deployment

Deploy the updated TanStack Start web app to Cloudflare Workers because Wrangler authentication and the Servify PTA deployment path are already proven.

- Bind `servify.uz` and `www.servify.uz` to the new worker.
- Remove the effective dependency on the missing Vercel deployment.
- Verify cache-busted and bare-root responses, responsive layout, navigation, title, and asset loading.
- Keep the production API separate; the public award adapter does not require backend secrets.

## Public PTA repository

Create a new public `asobirov/servify-pta` repository from an explicit curated export, not from the private repository's `.git` history.

Include:

- buildable evaluator-facing web app;
- open shared UI package;
- pure product/domain logic and tests;
- synthetic fixtures;
- `.env.example` containing placeholders only;
- README with product positioning, architecture, setup, commands, live URL, and simulation disclosure;
- architecture diagram or equivalent concise documentation.

Exclude:

- `.env` files and credentials;
- production infrastructure secrets and customer data;
- private repository history;
- license-gated HeroUI Pro code/assets;
- unrelated applications and private operational scripts.

Before publishing, scan the complete export for secrets, build and test it, initialize a fresh `main` branch, create the public GitHub repository, push, and verify anonymous access.

## Validation

Required checks, adjusted only when a package exposes an equivalent script:

- targeted formatting/lint on changed files;
- web typecheck and production build;
- API and database typechecks;
- targeted domain tests for business coverage, eligibility, exception replacement, and economics;
- root build after the PostHog blocker is resolved;
- `git diff --check`;
- secret scan of the public export;
- browser acceptance on desktop and mobile-width viewports;
- live checks for `servify.uz`, `www.servify.uz`, and anonymous GitHub access.

## Commit and change isolation

- Do not use `git add -A` in the dirty Servify worktree.
- Stage explicit files for every commit.
- Preserve and report the user's twelve pre-existing modified files.
- Keep modernization, web product, deployment, and public-export commits logically separated where time permits.

## Completion criteria

The task is complete when:

1. Servify contains the Saroi-aligned shared UI/config/env structure without replacing its working API protocol.
2. The Servify web application presents the approved B2C/P2P/B2B product and builds successfully.
3. `servify.uz` serves the new public application.
4. `asobirov/servify-pta` is public, buildable, documented, sanitized, and anonymously accessible.
5. Verification results and any pre-existing native limitations are reported truthfully.
