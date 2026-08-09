export type ServicePrimitive = "shift" | "work-order";
export type SupplySource = "own-roster" | "partner" | "servify-network";

export interface ProviderFixture {
  id: string;
  name: string;
  role: string;
  source: SupplySource;
  legalCapacity: "eligible" | "partner-required";
  trustScore: number;
  completedJobs: number;
  available: boolean;
}

export interface DemandFixture {
  id: string;
  label: string;
  primitive: ServicePrimitive;
  quantity: number;
  unitPrice: number;
}

export interface Assignment {
  demandId: string;
  providerId: string;
  source: SupplySource;
}

export const DEMANDS: readonly DemandFixture[] = [
  {
    id: "housekeeping",
    label: "Room-turnover housekeepers",
    primitive: "shift",
    quantity: 6,
    unitPrice: 140_000,
  },
  {
    id: "banquet",
    label: "Banquet service crew",
    primitive: "shift",
    quantity: 4,
    unitPrice: 280_000,
  },
  {
    id: "hvac",
    label: "Ballroom HVAC restoration",
    primitive: "work-order",
    quantity: 1,
    unitPrice: 1_200_000,
  },
] as const;

export const PROVIDERS: readonly ProviderFixture[] = [
  {
    id: "own-1",
    name: "Malika A.",
    role: "Housekeeper",
    source: "own-roster",
    legalCapacity: "eligible",
    trustScore: 96,
    completedJobs: 182,
    available: true,
  },
  {
    id: "own-2",
    name: "Nargiza K.",
    role: "Housekeeper",
    source: "own-roster",
    legalCapacity: "eligible",
    trustScore: 94,
    completedJobs: 144,
    available: true,
  },
  {
    id: "own-3",
    name: "Dilnoza R.",
    role: "Housekeeper",
    source: "own-roster",
    legalCapacity: "eligible",
    trustScore: 98,
    completedJobs: 211,
    available: true,
  },
  {
    id: "partner-1",
    name: "Aziza S.",
    role: "Housekeeper",
    source: "partner",
    legalCapacity: "partner-required",
    trustScore: 93,
    completedJobs: 128,
    available: true,
  },
  {
    id: "partner-2",
    name: "Shahnoza T.",
    role: "Housekeeper",
    source: "partner",
    legalCapacity: "partner-required",
    trustScore: 95,
    completedJobs: 163,
    available: true,
  },
  {
    id: "network-1",
    name: "Mohira U.",
    role: "Housekeeper",
    source: "servify-network",
    legalCapacity: "eligible",
    trustScore: 91,
    completedJobs: 76,
    available: true,
  },
  {
    id: "banquet-1",
    name: "Jasur M.",
    role: "Banquet server",
    source: "partner",
    legalCapacity: "partner-required",
    trustScore: 96,
    completedJobs: 206,
    available: true,
  },
  {
    id: "banquet-2",
    name: "Kamola D.",
    role: "Banquet server",
    source: "partner",
    legalCapacity: "partner-required",
    trustScore: 94,
    completedJobs: 118,
    available: true,
  },
  {
    id: "banquet-3",
    name: "Umid B.",
    role: "Banquet server",
    source: "servify-network",
    legalCapacity: "eligible",
    trustScore: 92,
    completedJobs: 89,
    available: true,
  },
  {
    id: "banquet-4",
    name: "Madina N.",
    role: "Banquet server",
    source: "servify-network",
    legalCapacity: "eligible",
    trustScore: 97,
    completedJobs: 172,
    available: true,
  },
  {
    id: "hvac-1",
    name: "Toshkent Climate LLC",
    role: "Licensed HVAC team",
    source: "partner",
    legalCapacity: "partner-required",
    trustScore: 98,
    completedJobs: 347,
    available: true,
  },
  {
    id: "backup-1",
    name: "Sevara Q.",
    role: "Housekeeper",
    source: "servify-network",
    legalCapacity: "eligible",
    trustScore: 95,
    completedJobs: 102,
    available: true,
  },
] as const;

const SOURCE_PRIORITY: readonly SupplySource[] = ["own-roster", "partner", "servify-network"];

export function createAssignments(
  demands: readonly DemandFixture[] = DEMANDS,
  providers: readonly ProviderFixture[] = PROVIDERS,
): Assignment[] {
  const used = new Set<string>();
  const assignments: Assignment[] = [];

  for (const demand of demands) {
    const role =
      demand.id === "housekeeping"
        ? "Housekeeper"
        : demand.id === "banquet"
          ? "Banquet server"
          : "Licensed HVAC team";
    const candidates = providers
      .filter((provider) => provider.available && provider.role === role)
      .sort(
        (left, right) =>
          SOURCE_PRIORITY.indexOf(left.source) - SOURCE_PRIORITY.indexOf(right.source) ||
          right.trustScore - left.trustScore,
      );

    for (const provider of candidates) {
      if (
        assignments.filter((assignment) => assignment.demandId === demand.id).length >=
        demand.quantity
      ) {
        break;
      }
      if (used.has(provider.id)) {
        continue;
      }
      used.add(provider.id);
      assignments.push({
        demandId: demand.id,
        providerId: provider.id,
        source: provider.source,
      });
    }
  }

  return assignments;
}

export function replaceAssignment(
  assignments: readonly Assignment[],
  cancelledProviderId: string,
  providers: readonly ProviderFixture[] = PROVIDERS,
): Assignment[] {
  const cancelled = assignments.find((assignment) => assignment.providerId === cancelledProviderId);
  if (!cancelled) {
    return [...assignments];
  }
  const used = new Set(assignments.map((assignment) => assignment.providerId));
  const role = providers.find((provider) => provider.id === cancelledProviderId)?.role;
  const replacement = providers
    .filter((provider) => provider.available && provider.role === role && !used.has(provider.id))
    .sort((left, right) => right.trustScore - left.trustScore)[0];

  if (!replacement) {
    return assignments.filter((assignment) => assignment.providerId !== cancelledProviderId);
  }

  return assignments.map((assignment) =>
    assignment.providerId === cancelledProviderId
      ? {
          demandId: assignment.demandId,
          providerId: replacement.id,
          source: replacement.source,
        }
      : assignment,
  );
}

export function calculateEconomics(demands: readonly DemandFixture[] = DEMANDS) {
  const supplyPayouts = demands.reduce(
    (sum, demand) => sum + demand.quantity * demand.unitPrice,
    0,
  );
  const laborValue = demands
    .filter((demand) => demand.primitive === "shift")
    .reduce((sum, demand) => sum + demand.quantity * demand.unitPrice, 0);
  const fulfillmentMargin = Math.round(laborValue * 0.12);
  const workOrderValue = demands
    .filter((demand) => demand.primitive === "work-order")
    .reduce((sum, demand) => sum + demand.quantity * demand.unitPrice, 0);
  const workOrderFee = Math.round(workOrderValue * 0.08);
  const allocatedSaas = 50_000;
  const platformRevenue = fulfillmentMargin + workOrderFee + allocatedSaas;

  return {
    allocatedSaas,
    clientInvoice: supplyPayouts + platformRevenue,
    fulfillmentMargin,
    platformRevenue,
    supplyPayouts,
    workOrderFee,
  };
}

export function formatUzs(value: number): string {
  return `${new Intl.NumberFormat("en-US").format(value)} UZS`;
}
