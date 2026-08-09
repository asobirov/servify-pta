# Servify PTA public export manifest

This manifest defines the evaluator-facing source-code export in the
`asobirov/servify-pta` public repository. It was exported from a reviewed commit
into a fresh history; Servify's private `.git` history was not copied.

## Include

Copy these files and directories explicitly:

```text
.gitignore
.env.example
README.md
package.json
bun.lock
bunfig.toml
turbo.json
apps/web/
packages/api/
packages/auth/
packages/config/
packages/db/
packages/env/
packages/i18n/
packages/ui/
packages/validators/
tooling/typescript/
docs/pta/
```

The export must remain buildable. Keep workspace manifests, TypeScript config,
database migrations, synthetic seeds, tests, and generated TanStack route data
that the included web application requires.

## Exclude

Do not export any of the following:

```text
.git/
.env
.env.*.local
node_modules/
.turbo/
.output/
dist/
build/
coverage/
apps/native/
apps/server/
docker-compose.prod.yml
```

Also exclude production credentials, real user or provider records, uploaded
documents, analytics exports, deployment-machine details, signing material,
private hostnames, and licensed UI source or assets that cannot be redistributed.

## Publication gates

Before creating the public repository:

1. Replace the scaffold README with an evaluator README covering the problem,
   B2C/P2P/B2B model, architecture, simulated-vs-live boundary, local setup,
   tests, live demo, and project-video links.
2. Review `.env.example` manually so it contains names and safe placeholders
   only. Confirm the web demo runs without production credentials.
3. Search the export and its Git history with a secret scanner. Investigate
   every hit; do not rely on `.gitignore` after a secret has been committed.
4. Run `bun install --frozen-lockfile`, the relevant tests, type checks, and the
   production web build from the clean export.
5. Confirm no HeroUI Pro package or gated asset is required by the public build.
6. Initialize a new repository with `main`, commit only the reviewed export,
   create `asobirov/servify-pta` as public, and push.
7. Verify the repository, README, and source files in an anonymous browser
   session before placing the URL in the PTA form.

## Deployment boundary

The public repository demonstrates the Servify product and selected domain
logic. Production secrets, infrastructure state, customer data, and operational
backends remain private. Any mocked workflow or integration must be labelled as
simulated in both the UI and README.
