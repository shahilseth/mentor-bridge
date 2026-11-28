/** Mirrors the `listings` table in schema.md §2. */
export type ListingKind = "teacher" | "academy";

export type Listing = {
  id: string;
  slug: string;
  ref_code: string;
  kind: ListingKind;
  name: string;
  contact_person: string | null;
  phone: string;
  whatsapp: string | null;
  subjects: string[];
  classes: string[];
  boards: string[];
  modes: string[];
  area: string;
  /** Villages a home tutor also travels to, beyond `area` (migration 0002, Phase 8). Used by P7.9's request matching. */
  serves_areas: string[];
  /** Free text when "Other village" was picked instead of a lib/config.ts AREAS value (migration 0002, Phase 8). */
  area_other: string | null;
  address: string | null;
  city: string;
  fee_min: number | null;
  fee_max: number | null;
  fee_note: string | null;
  timings: string | null;
  about: string | null;
  published: boolean;
  consent_at: string | null;
  last_verified_at: string | null;
  /** The rest of this block mirrors the Phase 8 columns added by migration 0002 (schema.md §3). */
  experience_years: number | null;
  qualification_level: string | null;
  qualification: string | null;
  languages: string[] | null;
  headline: string | null;
  /** 'self' = came in through /join; 'admin' = entered by the admin (schema.md §3). */
  source: "admin" | "self";
  /** Set by the admin's "Reject" on a /join sign-up (migration 0004, P8.8) — never set on source='admin' listings. */
  rejected_at: string | null;
  /**
   * Generated client-side once per /join draft (migration 0006, CR3) and carried through to
   * createSignupAction. Lets a resubmission (e.g. after a network error on step 5) find the
   * listing a first attempt already created instead of inserting a duplicate. Always null for
   * source='admin' listings.
   */
  submission_token: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * One "add to teaching list" entry (app_flow.md J2; schema.md §3 `teaching_entries`).
 * One track per `lib/config.ts` LEVEL_GROUPS group, plus "skill" (which has no class/exam
 * dimension at all — it's a separate SUBJECTS group). Keep in sync with LEVEL_GROUPS'
 * group keys; migration 0005 constrains teaching_entries.track to these. CR2 collapsed
 * CR1's 10 groups to 6 tracks (school/college/entrance/govt/abroad/skill) — "govt" merges
 * the old central/punjab/railway/defence/teaching/banking tracks into one.
 */
export type TeachingTrack = "school" | "college" | "entrance" | "govt" | "abroad" | "skill";

/** Shape kept in a JoinDraft / the admin form's client state — no id or sort yet. */
export type TeachingEntry = {
  track: TeachingTrack;
  classes: string[];
  subjects: string[];
};

/** Mirrors the `teaching_entries` table (migration 0002). */
export type TeachingEntryRecord = TeachingEntry & {
  id: string;
  listing_id: string;
  sort: number;
};

/**
 * Public search params, each a single value (a listing's own fields are arrays).
 * `level` is either a LEVEL_GROUPS option key (e.g. "c10") or "group:<groupKey>"
 * (e.g. "group:punjab") — CR1 §4.
 */
export type SearchFilters = {
  subject?: string;
  level?: string;
  area?: string;
  mode?: string;
  q?: string;
};

/** Client-side draft for the /request multi-step form (app_flow.md R1–R4, Phase 7). */
export type RequestDraft = {
  class: string;
  subjects: string[];
  all_subjects: boolean;
  board: string;
  mode: string;
  area: string;
  area_other: string;
  timings: string[];
  budget_min: string;
  budget_max: string;
  is_adult: string;
  name: string;
  student_name: string;
  phone: string;
  notes: string;
  consent: boolean;
  /** Set by RequestStepSend once the request is saved, so a reload of step 4 doesn't save it twice. */
  ref_code: string;
  /** Persisted alongside ref_code — ADMIN_WHATSAPP is server-only, so it can't be rebuilt on the client after a reload. */
  whatsapp_url: string;
};

/** Mirrors the `requests` table in schema.md §3 (migration 0002, Phase 7). */
export type RequestStatus = "new" | "contacted" | "matched" | "closed";

export type RequestRecord = {
  id: string;
  ref_code: string;
  is_adult: boolean;
  name: string;
  student_name: string | null;
  phone: string;
  class: string | null;
  subjects: string[];
  all_subjects: boolean;
  board: string | null;
  mode: string | null;
  area: string | null;
  area_other: string | null;
  timings: string[];
  budget_min: number | null;
  budget_max: number | null;
  notes: string | null;
  consent_at: string;
  /** Admin-ticked on /admin/requests (migration 0003) — not collected from the parent. */
  share_number_consent: boolean;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

/** Client-side draft for the /join multi-step form (app_flow.md J1–J5, Phase 8). */
export type JoinDraft = {
  kind: string; // "teacher" | "academy" | ""
  name: string;
  academy_name: string;
  phone: string;
  whatsapp: string;
  area: string;
  area_other: string;
  address: string;
  teaching_entries: TeachingEntry[];
  boards: string[];
  modes: string[];
  serves_areas: string[];
  experience_years: string;
  qualification_level: string;
  qualification: string;
  languages: string[];
  fee_min: string;
  fee_max: string;
  fee_note: string;
  timings: string;
  headline: string;
  about: string;
  consent: boolean;
  /**
   * Generated by JoinStepSend the first time it needs to save (CR3), before ref_code exists —
   * carried to createSignupAction so a resubmission (e.g. the save failed but actually landed)
   * can be matched to the listing it already created instead of creating a duplicate.
   */
  submission_token: string;
  /** Set by JoinStepSend once the sign-up is saved, so a reload of step 5 doesn't save it twice. */
  ref_code: string;
  /** Persisted alongside ref_code — ADMIN_WHATSAPP is server-only, so it can't be rebuilt on the client after a reload. */
  whatsapp_url: string;
};

/** Mirrors the `edit_tokens` table (migration 0002, Phase 8). */
export type EditToken = {
  id: string;
  listing_id: string;
  token_hash: string;
  created_at: string;
  revoked_at: string | null;
};

export type Channel = "whatsapp" | "call";

/** Mirrors the `listing_tap_counts` view in schema.md §2. */
export type TapCounts = {
  listing_id: string;
  whatsapp_total: number;
  call_total: number;
  whatsapp_30d: number;
  call_30d: number;
};
