import { createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  BadgeCheck,
  FileClock,
  Fingerprint,
  Gavel,
  History,
  ShieldCheck,
} from "lucide-react";

export const Route = createFileRoute("/trust")({ component: TrustPage });

const layers = [
  [
    Fingerprint,
    "Identity and provenance",
    "Record what was checked, by whom, through which source, on what date, and with what expiry.",
  ],
  [
    BadgeCheck,
    "Category eligibility",
    "Apply versioned rules for the exact work. Evidence for repair never becomes care or security authorization.",
  ],
  [
    FileClock,
    "Accepted engagement",
    "Keep the scope, price, schedule, responsibilities, consent, and later amendments in one shared record.",
  ],
  [
    History,
    "Evidence and work history",
    "Append events rather than silently rewriting them. Verified history comes only from platform-recorded work.",
  ],
  [
    Gavel,
    "Resolution and appeal",
    "Give customers, providers, and partners a visible incident path, explanation, and human review.",
  ],
  [
    AlertTriangle,
    "Legal-capacity routing",
    "Route work to a self-employed provider, individual entrepreneur, licensed company, or partner agency as the category requires.",
  ],
] as const;

function TrustPage() {
  return (
    <main className="min-h-full bg-background">
      <section className="border-border border-b bg-[#103f36] text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
          <span className="grid size-12 place-items-center rounded-2xl bg-emerald-300 text-[#103f36]">
            <ShieldCheck className="size-6" />
          </span>
          <h1 className="mt-7 max-w-4xl font-display font-semibold text-5xl tracking-tight sm:text-6xl">
            Trust infrastructure that shows its work.
          </h1>
          <p className="mt-5 max-w-3xl text-emerald-50/70 text-lg leading-8">
            Servify does not sell government qualifications or promise absolute safety. It preserves
            provenance, applies category rules, documents the engagement, and makes failure
            resolvable.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {layers.map(([Icon, title, copy]) => (
            <article className="rounded-3xl border border-border bg-card p-6" key={title}>
              <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <h2 className="mt-6 font-display font-semibold text-xl">{title}</h2>
              <p className="mt-2 text-muted-foreground text-sm leading-6">{copy}</p>
            </article>
          ))}
        </div>
        <div className="mt-10 rounded-3xl border border-amber-500/25 bg-amber-500/8 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-300" />
            <div>
              <h2 className="font-semibold">Production truth condition</h2>
              <p className="mt-2 text-muted-foreground text-sm leading-6">
                When a source is unavailable, proof expires, or category law is uncertain, Servify
                returns review required or blocks new work. The award preview uses synthetic records
                and makes no external identity, payment, messaging, or government calls.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
