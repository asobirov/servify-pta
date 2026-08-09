import { describe, expect, it } from "bun:test";

import {
  calculateEconomics,
  createAssignments,
  DEMANDS,
  PROVIDERS,
  replaceAssignment,
} from "./demo-domain";

describe("Servify operating-network demo", () => {
  it("fills the hotel demand through the configured supply waterfall", () => {
    const assignments = createAssignments();

    expect(assignments).toHaveLength(11);
    expect(assignments.slice(0, 3).every((item) => item.source === "own-roster")).toBe(true);
    expect(assignments.some((item) => item.source === "partner")).toBe(true);
    expect(assignments.some((item) => item.source === "servify-network")).toBe(true);
  });

  it("keeps a real capacity gap visible", () => {
    const assignments = createAssignments(DEMANDS, PROVIDERS.slice(0, 4));

    expect(assignments).toHaveLength(4);
  });

  it("replaces a cancellation without rewriting the rest of the roster", () => {
    const assignments = createAssignments();
    const cancelled = assignments.find((assignment) => assignment.demandId === "housekeeping");
    expect(cancelled).toBeDefined();

    const updated = replaceAssignment(assignments, cancelled?.providerId ?? "");
    expect(updated).toHaveLength(assignments.length);
    expect(updated.some((assignment) => assignment.providerId === "backup-1")).toBe(true);
  });

  it("reconciles the illustrative invoice and platform revenue", () => {
    expect(calculateEconomics()).toEqual({
      allocatedSaas: 50_000,
      clientInvoice: 3_541_200,
      fulfillmentMargin: 235_200,
      platformRevenue: 381_200,
      supplyPayouts: 3_160_000,
      workOrderFee: 96_000,
    });
  });
});
