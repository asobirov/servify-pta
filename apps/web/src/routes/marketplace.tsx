import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Hammer,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Star,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/marketplace")({
  component: MarketplacePage,
});

const categories = [
  ["All services", Search],
  ["Repair", Wrench],
  ["Build & install", Hammer],
  ["Care", HeartHandshake],
] as const;

const providers = [
  {
    name: "Rustam Karimov",
    category: "Repair",
    service: "Appliance diagnostics & repair",
    area: "Yunusabad, Tashkent",
    rating: 4.9,
    jobs: 214,
    price: "from 180,000 UZS",
    initials: "RK",
    proof: "Identity · category standard · 18-month history",
  },
  {
    name: "Mebel Craft Team",
    category: "Build & install",
    service: "Measured fitted furniture",
    area: "Mirabad, Tashkent",
    rating: 4.8,
    jobs: 96,
    price: "quote after measure",
    initials: "MC",
    proof: "Registered company · workshop · 12-month warranty",
  },
  {
    name: "Dilbar Nematova",
    category: "Care",
    service: "Recurring household support",
    area: "Chilanzar, Tashkent",
    rating: 5,
    jobs: 128,
    price: "from 90,000 UZS",
    initials: "DN",
    proof: "Identity · references · consent policy",
  },
  {
    name: "Climate Pro LLC",
    category: "Repair",
    service: "Commercial and home HVAC",
    area: "Tashkent city",
    rating: 4.9,
    jobs: 347,
    price: "from 350,000 UZS",
    initials: "CP",
    proof: "Registered company · insured team · warranty",
  },
] as const;

function MarketplacePage() {
  const [category, setCategory] = useState("All services");
  const [query, setQuery] = useState("");
  const results = useMemo(
    () =>
      providers.filter(
        (provider) =>
          (category === "All services" || provider.category === category) &&
          `${provider.name} ${provider.service}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [category, query],
  );

  return (
    <main className="min-h-full bg-background">
      <section className="border-border border-b bg-card/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
          <p className="font-semibold text-primary text-xs uppercase tracking-[0.16em]">
            Servify for households
          </p>
          <h1 className="mt-3 max-w-3xl font-display font-semibold text-4xl tracking-tight sm:text-5xl">
            Find someone qualified for this exact job.
          </h1>
          <p className="mt-4 max-w-2xl text-muted-foreground leading-7">
            Compare source-aware proof, agree on the scope, and keep completion, payment, warranty,
            and resolution attached to the work.
          </p>
          <label className="mt-8 flex h-13 max-w-2xl items-center gap-3 rounded-2xl border border-border bg-background px-4 shadow-sm">
            <Search className="size-5 text-muted-foreground" />
            <span className="sr-only">Search services and providers</span>
            <input
              className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What needs to be done?"
              value={query}
            />
          </label>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <div className="flex gap-2 overflow-x-auto pb-2">
          {categories.map(([label, Icon]) => (
            <button
              className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl px-4 font-semibold text-sm ${category === label ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground"}`}
              key={label}
              onClick={() => setCategory(label)}
              type="button"
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        <div className="mt-8 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-semibold text-2xl">Verified matches</h2>
            <p className="mt-1 text-muted-foreground text-sm">
              {results.length} synthetic profiles for the award preview
            </p>
          </div>
          <span className="hidden items-center gap-2 text-muted-foreground text-sm sm:inline-flex">
            <MapPin className="size-4" /> Tashkent
          </span>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {results.map((provider) => (
            <article
              className="rounded-3xl border border-border bg-card p-5 transition hover:border-primary/35 hover:shadow-lg"
              key={provider.name}
            >
              <div className="flex items-start gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 font-display font-semibold text-lg text-primary">
                  {provider.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-semibold text-xl">{provider.name}</h3>
                    <BadgeCheck className="size-4 text-primary" />
                  </div>
                  <p className="mt-1 text-muted-foreground text-sm">{provider.service}</p>
                  <p className="mt-2 flex items-center gap-1.5 text-muted-foreground text-xs">
                    <MapPin className="size-3.5" /> {provider.area}
                  </p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-background p-3 text-center">
                <div>
                  <p className="inline-flex items-center gap-1 font-semibold">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" /> {provider.rating}
                  </p>
                  <p className="mt-1 text-muted-foreground text-[11px]">rating</p>
                </div>
                <div>
                  <p className="font-semibold">{provider.jobs}</p>
                  <p className="mt-1 text-muted-foreground text-[11px]">completed</p>
                </div>
                <div>
                  <p className="font-semibold text-xs">{provider.price}</p>
                  <p className="mt-1 text-muted-foreground text-[11px]">illustrative</p>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-2 text-muted-foreground text-xs leading-5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{provider.proof}</span>
              </div>
              <button
                className="mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground text-sm"
                type="button"
              >
                View Trust Passport <ArrowRight className="size-4" />
              </button>
            </article>
          ))}
        </div>

        {results.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-border p-12 text-center">
            <Search className="mx-auto size-6 text-muted-foreground" />
            <h3 className="mt-4 font-semibold">No matching demo providers</h3>
            <p className="mt-1 text-muted-foreground text-sm">
              Try another service or clear the search.
            </p>
          </div>
        ) : null}

        <div className="mt-10 rounded-3xl border border-primary/20 bg-primary/7 p-6 sm:flex sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
            <div>
              <h3 className="font-semibold">Need a full crew or recurring coverage?</h3>
              <p className="mt-1 text-muted-foreground text-sm">
                Business ordering adds rosters, partner dispatch, replacement SLA, consolidated
                billing, and API access.
              </p>
            </div>
          </div>
          <Link
            className="mt-5 inline-flex items-center gap-2 font-semibold text-primary text-sm sm:mt-0"
            to="/operations"
          >
            Open Business <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </main>
  );
}
