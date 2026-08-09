import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  Clock3,
  Hammer,
  HeartHandshake,
  House,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";

export const Route = createFileRoute("/")({ component: HomePage });

const householdServices = [
  {
    icon: Wrench,
    title: "Repair & maintenance",
    copy: "Diagnostics, approved scope, tested completion, and warranty.",
  },
  {
    icon: Hammer,
    title: "Build & install",
    copy: "Measured projects, versioned approvals, milestones, and handover.",
  },
  {
    icon: HeartHandshake,
    title: "Care & recurring help",
    copy: "Category-specific consent, schedules, handoffs, and incident paths.",
  },
] as const;

const networkLayers = [
  [House, "Your own roster", "Use people your business already trusts."],
  [Users, "Partner agencies", "Expand through verified local operators."],
  [Sparkles, "Servify network", "Fill the final gap with eligible providers."],
] as const;

function HomePage() {
  return (
    <main className="overflow-hidden bg-background">
      <section className="relative border-border border-b">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_20%,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_40%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.08fr_.92fr] lg:items-center lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/8 px-3 py-1.5 font-medium text-primary text-sm">
              <ShieldCheck className="size-4" /> Verified service operations
            </div>
            <h1 className="max-w-4xl font-display font-semibold text-5xl text-foreground tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Trusted service,
              <span className="block text-primary">ready when life happens.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-muted-foreground leading-8">
              Book an accountable household outcome or operate verified shifts, crews, and work
              orders across your business—through one network.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground transition hover:opacity-90"
                to="/marketplace"
              >
                Find a trusted provider <ArrowRight className="size-4" />
              </Link>
              <Link
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 font-semibold text-foreground transition hover:border-primary/40"
                to="/operations"
              >
                Run business operations <BriefcaseBusiness className="size-4" />
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-muted-foreground text-sm">
              {["Category-aware eligibility", "Documented work", "Human review & resolution"].map(
                (item) => (
                  <span className="inline-flex items-center gap-2" key={item}>
                    <CheckCircle2 className="size-4 text-primary" /> {item}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-[2rem] border border-border bg-card p-4 shadow-2xl shadow-primary/10 sm:p-6">
              <div className="flex items-start justify-between gap-4 border-border border-b pb-5">
                <div>
                  <p className="font-medium text-muted-foreground text-sm">
                    Silk Road Hotel · Tashkent
                  </p>
                  <h2 className="mt-1 font-display font-semibold text-2xl tracking-tight">
                    Conference operations
                  </h2>
                </div>
                <span className="rounded-full bg-emerald-500/12 px-3 py-1 font-semibold text-emerald-600 text-xs dark:text-emerald-400">
                  11 / 11 covered
                </span>
              </div>
              <div className="mt-5 grid gap-3">
                {[
                  ["6 housekeepers", "08:00–16:00", "Own + partner + network"],
                  ["4 banquet servers", "15:00–23:00", "Partner + network"],
                  ["HVAC work order", "Complete by 14:00", "Licensed partner"],
                ].map(([label, time, source]) => (
                  <div
                    className="grid grid-cols-[auto_1fr] gap-3 rounded-2xl border border-border bg-background/70 p-4 sm:grid-cols-[auto_1fr_auto]"
                    key={label}
                  >
                    <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                      <Users className="size-4" />
                    </span>
                    <div>
                      <p className="font-semibold text-sm">{label}</p>
                      <p className="mt-0.5 text-muted-foreground text-xs">{source}</p>
                    </div>
                    <span className="col-start-2 inline-flex items-center gap-1.5 text-muted-foreground text-xs sm:col-start-auto">
                      <Clock3 className="size-3.5" /> {time}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-2xl bg-primary p-4 text-primary-foreground">
                <div className="flex items-center gap-3">
                  <BadgeCheck className="size-5" />
                  <div>
                    <p className="font-semibold text-sm">Replacement completed in 11 minutes</p>
                    <p className="mt-0.5 text-primary-foreground/70 text-xs">
                      Append-only event · SLA preserved · buyer notified
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="max-w-2xl">
          <p className="font-semibold text-primary text-sm uppercase tracking-[0.18em]">
            For everyday life
          </p>
          <h2 className="mt-3 font-display font-semibold text-4xl tracking-tight">
            Order the outcome, not a phone number.
          </h2>
          <p className="mt-4 text-muted-foreground leading-7">
            Every category has its own proof, agreement, completion, and resolution rules. A repair
            credential never silently becomes care eligibility.
          </p>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {householdServices.map(({ icon: Icon, title, copy }) => (
            <article
              className="rounded-3xl border border-border bg-card p-6 transition hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-lg"
              key={title}
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-6 font-display font-semibold text-xl">{title}</h3>
              <p className="mt-2 text-muted-foreground text-sm leading-6">{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-border border-y bg-card/45">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[.85fr_1.15fr] lg:items-center">
          <div>
            <p className="font-semibold text-primary text-sm uppercase tracking-[0.18em]">
              For service businesses
            </p>
            <h2 className="mt-3 font-display font-semibold text-4xl tracking-tight">
              One control plane for every source of capacity.
            </h2>
            <p className="mt-4 text-muted-foreground leading-7">
              Hotels, restaurants, retailers, offices, and property operators can order through a
              dashboard or API. Servify finds the safest fulfillment path and keeps the operational
              record intact.
            </p>
            <Link
              className="mt-7 inline-flex items-center gap-2 font-semibold text-primary"
              to="/operations"
            >
              Open the operations demo <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid gap-3">
            {networkLayers.map(([Icon, title, copy], index) => (
              <div
                className="flex items-center gap-4 rounded-2xl border border-border bg-background p-5"
                key={title}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-semibold text-primary-foreground text-sm">
                  {index + 1}
                </span>
                <Icon className="size-5 shrink-0 text-primary" />
                <div>
                  <h3 className="font-semibold">{title}</h3>
                  <p className="mt-0.5 text-muted-foreground text-sm">{copy}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="rounded-[2rem] bg-[#103f36] px-6 py-12 text-white sm:px-12 lg:flex lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-semibold text-emerald-200 text-sm uppercase tracking-[0.18em]">
              Trust you can inspect
            </p>
            <h2 className="mt-3 font-display font-semibold text-4xl tracking-tight">
              Verification is evidence—not a badge for sale.
            </h2>
            <p className="mt-4 text-emerald-50/70 leading-7">
              Servify records issuer, method, reviewer, dates, expiry, category rules, agreements,
              evidence, incidents, and appeals. Government authorization is never implied.
            </p>
          </div>
          <Link
            className="mt-8 inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 font-semibold text-[#103f36] lg:mt-0"
            to="/trust"
          >
            Explore the trust layer <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      <section className="border-border border-t px-5 py-5 text-center text-muted-foreground text-xs sm:px-8">
        Award preview with synthetic data. Identity, payment, messaging, and government integrations
        are simulated unless explicitly marked live.
      </section>
    </main>
  );
}
