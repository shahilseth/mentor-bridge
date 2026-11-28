/**
 * CR3: covers createSignup()'s two fixes — a repeated submission_token returns the
 * already-saved listing instead of inserting a duplicate, and a failure partway through
 * (after the listing insert already committed) rolls that insert back rather than leaving a
 * half-written sign-up visible in admin. Mocks @supabase/supabase-js with a tiny in-memory
 * table so these DB-dependent paths are testable without a real Supabase project — no other
 * lib/data.ts function needed this treatment before, since they're all pure reads/writes with
 * no commit-order invariant to protect.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NewSignup } from "./data";
import type { TeachingEntry } from "./types";

type Row = Record<string, unknown>;

function makeFakeTables() {
  return { listings: [] as Row[], teaching_entries: [] as Row[] };
}

let tables = makeFakeTables();
let nextId = 1;
let failTeachingEntriesInsert = false;

function fakeBuilder(table: string) {
  let op: "select" | "insert" | "delete" = "select";
  let payload: Row[] = [];
  const filters: Array<(row: Row) => boolean> = [];

  function run(): { data: unknown; error: { message: string } | null } {
    const rows = tables[table as keyof typeof tables];
    if (op === "select") {
      return { data: rows.filter((r) => filters.every((f) => f(r))), error: null };
    }
    if (op === "delete") {
      const matched = rows.filter((r) => filters.every((f) => f(r)));
      tables[table as keyof typeof tables] = rows.filter((r) => !matched.includes(r));
      return { data: matched, error: null };
    }
    // insert
    if (table === "teaching_entries" && failTeachingEntriesInsert) {
      return { data: null, error: { message: "simulated insert failure" } };
    }
    const inserted = payload.map((item) => ({
      id: String(nextId++),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...item,
    }));
    rows.push(...inserted);
    return { data: inserted, error: null };
  }

  const api: Record<string, unknown> = {
    select: () => api,
    insert: (rows: Row | Row[]) => {
      op = "insert";
      payload = Array.isArray(rows) ? rows : [rows];
      return api;
    },
    delete: () => {
      op = "delete";
      return api;
    },
    eq: (col: string, val: unknown) => {
      filters.push((r) => r[col] === val);
      return api;
    },
    like: (col: string, pattern: string) => {
      const prefix = pattern.replace(/%$/, "");
      filters.push((r) => typeof r[col] === "string" && (r[col] as string).startsWith(prefix));
      return api;
    },
    maybeSingle: async () => {
      const { data, error } = run();
      const rows = (data as Row[]) ?? [];
      return { data: rows[0] ?? null, error };
    },
    single: async () => {
      const { data, error } = run();
      const rows = (data as Row[]) ?? [];
      if (error) return { data: null, error };
      return { data: rows[0] ?? null, error: null };
    },
    then: (resolve: (v: unknown) => unknown, reject?: (e: unknown) => unknown) =>
      Promise.resolve(run()).then(resolve, reject),
  };
  return api;
}

vi.mock("server-only", () => ({}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ from: (table: string) => fakeBuilder(table) }),
}));

beforeEach(() => {
  tables = makeFakeTables();
  nextId = 1;
  failTeachingEntriesInsert = false;
  process.env.SUPABASE_URL = "http://localhost";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
  vi.resetModules();
});

const SCHOOL_ENTRY: TeachingEntry[] = [{ track: "school", classes: ["c9", "c10"], subjects: ["maths"] }];

function signupInput(overrides: Partial<NewSignup> = {}): NewSignup {
  return {
    submission_token: "token-1",
    kind: "teacher" as const,
    name: "Sample Teacher",
    contact_person: null,
    phone: "9999900012",
    whatsapp: null,
    area: "dhuri-town",
    area_other: null,
    address: null,
    serves_areas: [],
    boards: [],
    modes: ["home"],
    experience_years: 5,
    qualification_level: "graduate",
    qualification: null,
    languages: ["punjabi"],
    fee_min: null,
    fee_max: null,
    fee_note: null,
    timings: null,
    headline: null,
    about: "Teaches maths.",
    teaching_entries: SCHOOL_ENTRY,
    ...overrides,
  };
}

describe("createSignup", () => {
  it("success path: saves the listing and its teaching entries, returns ok", async () => {
    const { createSignup } = await import("./data");
    const listing = await createSignup(signupInput());

    expect(listing.name).toBe("Sample Teacher");
    expect(listing.source).toBe("self");
    expect(listing.published).toBe(false);
    expect(tables.listings).toHaveLength(1);
    expect(tables.teaching_entries).toHaveLength(1);
  });

  it("duplicate case: resubmitting the same submission_token returns the existing listing, no second insert", async () => {
    const { createSignup } = await import("./data");
    const first = await createSignup(signupInput());
    const second = await createSignup(signupInput());

    expect(second.id).toBe(first.id);
    expect(tables.listings).toHaveLength(1);
    expect(tables.teaching_entries).toHaveLength(1);
  });

  it("a different submission_token is a genuinely new sign-up", async () => {
    const { createSignup } = await import("./data");
    await createSignup(signupInput({ submission_token: "token-1" }));
    await createSignup(signupInput({ submission_token: "token-2", name: "Sample Teacher Two" }));

    expect(tables.listings).toHaveLength(2);
  });

  it("rolls back the listing if the teaching_entries write fails, instead of leaving a half-saved sign-up", async () => {
    const { createSignup } = await import("./data");
    failTeachingEntriesInsert = true;

    await expect(createSignup(signupInput())).rejects.toThrow();
    expect(tables.listings).toHaveLength(0);
    expect(tables.teaching_entries).toHaveLength(0);
  });

  it("after a rolled-back attempt, retrying with the same token saves cleanly", async () => {
    const { createSignup } = await import("./data");
    failTeachingEntriesInsert = true;
    await expect(createSignup(signupInput())).rejects.toThrow();

    failTeachingEntriesInsert = false;
    const listing = await createSignup(signupInput());

    expect(tables.listings).toHaveLength(1);
    expect(tables.teaching_entries).toHaveLength(1);
    expect(listing.name).toBe("Sample Teacher");
  });
});
