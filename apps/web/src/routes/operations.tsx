import { createFileRoute } from "@tanstack/react-router";
import {
  Activity,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  Code2,
  FileCheck2,
  RefreshCcw,
  ShieldCheck,
  UserRoundCheck,
  Users,
  Webhook,
} from "lucide-react";
import { useMemo, useState } from "react";

import {
  calculateEconomics,
  createAssignments,
  DEMANDS,
  formatUzs,
  PROVIDERS,
  replaceAssignment,
} from "@/lib/demo-domain";

export const Route = createFileRoute("/operations")({
  component: OperationsPage,
});

type View = "overview" | "workforce" | "api" | "billing";

const SOURCE_LABEL = {
  "own-roster": "Own roster",
  partner: "Partner agency",
  "servify-network": "Servify network",
} as const;

function OperationsPage() {
  const initialAssignments = useMemo(() => createAssignments(), []);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [view, setView] = useState<View>("overview");
  const [replacementDone, setReplacementDone] = useState(false);
  const economics = calculateEconomics();
  const sourceCounts = assignments.reduce(
    (counts, assignment) => {
      counts[assignment.source] += 1;
      return counts;
    },
    { "own-roster": 0, partner: 0, "servify-network": 0 },
  );

  const simulateCancellation = () => {
    setAssignments((current) => replaceAssignment(current, "own-1"));
    setReplacementDone(true);
  };

  return (
    <main className="min-h-full bg-background">
      <div className="border-border border-b bg-card/60">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1.5 font-semibold text-primary text-xs">
                <Building2 className="size-3.5" /> SERVIFY BUSINESS · LIVE POC
              </div>
              <h1 className="mt-4 font-display font-semibold text-4xl tracking-tight sm:text-5xl">
                Silk Road Hotel command center
              </h1>
              <p className="mt-3 max-w-3xl text-muted-foreground leading-7">
                Central Asia Hospitality Forum · 180 guests · dashboard order · hybrid verified
                supply · one operating record.
              </p>
            </div>
            <div className="flex gap-3">
              <div className="rounded-2xl border border-border bg-background px-4 py-3">
                <p className="text-muted-foreground text-xs">Coverage</p>
                <p className="mt-1 font-display font-semibold text-xl">{assignments.length} / 11</p>
              </div>
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-3">
                <p className="text-emerald-700 text-xs dark:text-emerald-300">SLA status</p>
                <p className="mt-1 font-display font-semibold text-emerald-700 text-xl dark:text-emerald-300">
                  On track
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <nav aria-label="Operations sections" className="mb-8 flex gap-2 overflow-x-auto pb-1">
          {(
            [
              ["overview", Activity, "Command center"],
              ["workforce", Users, "Workforce"],
              ["api", Code2, "API & webhooks"],
              ["billing", CircleDollarSign, "Billing & SLA"],
            ] as const
          ).map(([id, Icon, label]) => (
            <button
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 font-semibold text-sm transition ${
                view === id
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
              key={id}
              onClick={() => setView(id)}
              type="button"
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </nav>

        {view === "overview" ? (
          <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
            <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-primary text-xs uppercase tracking-[0.16em]">
                    Demand package
                  </p>
                  <h2 className="mt-2 font-display font-semibold text-2xl">
                    Three outcomes, two primitives
                  </h2>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-muted-foreground text-xs">
                  Synthetic order
                </span>
              </div>
              <div className="mt-6 grid gap-3">
                {DEMANDS.map((demand) => {
                  const covered = assignments.filter(
                    (assignment) => assignment.demandId === demand.id,
                  ).length;
                  return (
                    <article
                      className="rounded-2xl border border-border bg-background p-4"
                      key={demand.id}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-md bg-primary/10 px-2 py-1 font-semibold text-primary text-[11px] uppercase">
                              {demand.primitive}
                            </span>
                            <h3 className="font-semibold">{demand.label}</h3>
                          </div>
                          <p className="mt-2 text-muted-foreground text-sm">
                            {formatUzs(demand.unitPrice)} per{" "}
                            {demand.primitive === "shift" ? "shift" : "completed outcome"}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-display font-semibold text-xl">
                            {covered} / {demand.quantity}
                          </p>
                          <p className="text-muted-foreground text-xs">verified coverage</p>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
              <p className="font-semibold text-primary text-xs uppercase tracking-[0.16em]">
                Dispatch waterfall
              </p>
              <h2 className="mt-2 font-display font-semibold text-2xl">
                Use the safest available supply
              </h2>
              <div className="mt-6 grid gap-3">
                {Object.entries(sourceCounts).map(([source, count], index) => (
                  <div
                    className="flex items-center gap-4 rounded-2xl border border-border bg-background p-4"
                    key={source}
                  >
                    <span className="grid size-9 place-items-center rounded-full bg-primary font-semibold text-primary-foreground text-xs">
                      {index + 1}
                    </span>
                    <div className="flex-1">
                      <p className="font-semibold text-sm">
                        {SOURCE_LABEL[source as keyof typeof SOURCE_LABEL]}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        Policy and legal capacity checked
                      </p>
                    </div>
                    <span className="font-display font-semibold text-xl">{count}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-3xl border border-border bg-card p-5 sm:p-6 xl:col-span-2">
              <div className="grid gap-5 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-300">
                    <RefreshCcw className="size-4" />
                    <p className="font-semibold text-xs uppercase tracking-[0.16em]">
                      Exception rehearsal
                    </p>
                  </div>
                  <h2 className="mt-2 font-display font-semibold text-2xl">
                    {replacementDone
                      ? "Replacement completed in 11 minutes"
                      : "Malika cancels before check-in"}
                  </h2>
                  <p className="mt-2 text-muted-foreground text-sm leading-6">
                    {replacementDone
                      ? "Sevara Q. accepted from the Servify network. The original event remains in the audit history; the hotel and agency receive the update."
                      : "Run the deterministic replacement workflow to prove that a staffing failure becomes an owned operational event—not a phone-call scramble."}
                  </p>
                </div>
                <button
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60"
                  disabled={replacementDone}
                  onClick={simulateCancellation}
                  type="button"
                >
                  {replacementDone ? (
                    <CheckCircle2 className="size-4" />
                  ) : (
                    <RefreshCcw className="size-4" />
                  )}
                  {replacementDone ? "SLA preserved" : "Simulate cancellation"}
                </button>
              </div>
            </section>
          </div>
        ) : null}

        {view === "workforce" ? (
          <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-semibold text-primary text-xs uppercase tracking-[0.16em]">
                  Verified workforce
                </p>
                <h2 className="mt-2 font-display font-semibold text-2xl">
                  Assignment-level eligibility
                </h2>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-3 py-1 font-semibold text-emerald-700 text-xs dark:text-emerald-300">
                11 eligible · 0 unresolved
              </span>
            </div>
            <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {assignments.map((assignment) => {
                const provider = PROVIDERS.find((item) => item.id === assignment.providerId);
                if (!provider) return null;
                return (
                  <article
                    className="rounded-2xl border border-border bg-background p-4"
                    key={`${assignment.demandId}-${assignment.providerId}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                        <UserRoundCheck className="size-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold">{provider.name}</h3>
                        <p className="text-muted-foreground text-sm">{provider.role}</p>
                      </div>
                      <span className="font-display font-semibold text-primary">
                        {provider.trustScore}
                      </span>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-border border-t pt-3 text-xs">
                      <span className="text-muted-foreground">{SOURCE_LABEL[provider.source]}</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-300">
                        <BadgeCheck className="size-3.5" /> Eligible
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ) : null}

        {view === "api" ? <ApiPanel /> : null}
        {view === "billing" ? (
          <BillingPanel economics={economics} replacementDone={replacementDone} />
        ) : null}
      </div>
    </main>
  );
}

function ApiPanel() {
  const request = `POST /v1/orders\n{\n  "location_id": "silk-road-tashkent",\n  "event": "Central Asia Hospitality Forum",\n  "demand": [\n    { "type": "shift", "role": "housekeeper", "quantity": 6 },\n    { "type": "shift", "role": "banquet_server", "quantity": 4 },\n    { "type": "work_order", "category": "hvac", "quantity": 1 }\n  ]\n}`;
  const response = `202 Accepted\n{\n  "order_id": "srv_ord_2408",\n  "coverage": "ready",\n  "assigned": 11,\n  "webhooks": ["coverage.updated", "assignment.replaced", "invoice.ready"]\n}`;

  return (
    <section className="grid gap-6 lg:grid-cols-2">
      {[
        ["Request", request],
        ["Response", response],
      ].map(([label, value]) => (
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6" key={label}>
          <div className="flex items-center justify-between">
            <h2 className="font-display font-semibold text-2xl">{label}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary text-xs">
              <Code2 className="size-3.5" /> Simulated
            </span>
          </div>
          <pre className="mt-5 overflow-x-auto rounded-2xl bg-[#10221e] p-5 text-emerald-100 text-xs leading-6">
            {value}
          </pre>
        </div>
      ))}
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 lg:col-span-2">
        <div className="flex items-center gap-3">
          <Webhook className="size-5 text-primary" />
          <h2 className="font-display font-semibold text-2xl">Integration contract</h2>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {["coverage.updated", "assignment.replaced", "invoice.ready"].map((event) => (
            <div className="rounded-2xl border border-border bg-background p-4" key={event}>
              <p className="font-mono font-semibold text-sm">{event}</p>
              <p className="mt-1 text-muted-foreground text-xs">
                Signed delivery · retry policy · audit ID
              </p>
            </div>
          ))}
        </div>
        <p className="mt-5 text-muted-foreground text-sm">
          No network calls are made in this award preview. The payloads demonstrate the proposed
          contract.
        </p>
      </div>
    </section>
  );
}

function BillingPanel({
  economics,
  replacementDone,
}: {
  economics: ReturnType<typeof calculateEconomics>;
  replacementDone: boolean;
}) {
  const rows = [
    ["Supply payouts", economics.supplyPayouts],
    ["Fulfillment margin", economics.fulfillmentMargin],
    ["Work-order fee", economics.workOrderFee],
    ["Allocated location SaaS", economics.allocatedSaas],
  ] as const;
  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_.8fr]">
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <FileCheck2 className="size-5 text-primary" />
          <h2 className="font-display font-semibold text-2xl">Consolidated invoice</h2>
        </div>
        <div className="mt-6 divide-y divide-border">
          {rows.map(([label, amount]) => (
            <div className="flex items-center justify-between py-4" key={label}>
              <span className="text-muted-foreground text-sm">{label}</span>
              <span className="font-semibold">{formatUzs(amount)}</span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-end justify-between rounded-2xl bg-primary/8 p-4">
          <span className="font-semibold">Client invoice</span>
          <span className="font-display font-semibold text-2xl text-primary">
            {formatUzs(economics.clientInvoice)}
          </span>
        </div>
      </div>
      <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <ShieldCheck className="size-6 text-primary" />
        <h2 className="mt-4 font-display font-semibold text-2xl">SLA record</h2>
        <div className="mt-6 grid gap-3">
          {[
            ["Coverage confirmed", "100%"],
            ["Replacement target", "< 20 min"],
            ["Actual replacement", replacementDone ? "11 min" : "Not exercised"],
            ["Evidence completeness", "100%"],
          ].map(([label, value]) => (
            <div
              className="flex items-center justify-between rounded-2xl border border-border bg-background p-4"
              key={label}
            >
              <span className="text-muted-foreground text-sm">{label}</span>
              <span className="font-semibold text-sm">{value}</span>
            </div>
          ))}
        </div>
        <p className="mt-5 text-muted-foreground text-xs leading-5">
          Illustrative economics and SLA terms. They are product hypotheses, not validated traction
          or live payments.
        </p>
      </div>
    </section>
  );
}
