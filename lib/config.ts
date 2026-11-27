/**
 * Single source of truth for app identity and the allowed values behind every
 * filter, checkbox and dropdown. Search params and form submissions are
 * checked against these lists; unknown values are ignored (rules.md §3).
 */

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Mentor Bridge";
export const CITY = process.env.NEXT_PUBLIC_CITY ?? "Dhuri";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** A listing not re-confirmed within this many days is flagged in the admin dashboard. */
export const STALE_AFTER_DAYS = 60;

export type ConfigOption = {
  /** Stored in the database. Stable — never rename once data exists. */
  value: string;
  /** Shown to users. Safe to change anytime. */
  label: string;
};

export type ConfigGroup = {
  group: string;
  options: ConfigOption[];
};

/** A class/exam option. `key` is stored in the database (listings.classes); labels can change freely. */
export type LevelOption = {
  key: string;
  label: string;
  /** Shorter label for compact listing summaries (lib/format.ts levelsSummary). Defaults to `label`. */
  short: string;
  /**
   * CR2: splits a group's chip picker into labeled sub-boxes within the same tab, without
   * creating a second track/tab — e.g. Banking gets its own box inside "Government jobs"
   * but is still picked, stored and validated as part of the single `govt` track.
   * Undefined options render in the group's main (unlabeled) box.
   */
  section?: string;
};

export type LevelGroup = {
  key: string;
  label: string;
  options: LevelOption[];
};

function lvl(key: string, label: string, short?: string, section?: string): LevelOption {
  return { key, label, short: short ?? label, section };
}

/**
 * Class/exam options a listing can be tagged with (CR1, replacing the old flat CLASSES
 * list; CR2 collapsed CR1's 10 groups to 6 — School, College, Entrance exams, Government
 * jobs, Study abroad, plus the "skill" track, which isn't a LEVEL_GROUPS group at all).
 * Grouped under <optgroup>-friendly headings; order here is the display order everywhere
 * (public filter, home quick buttons, listing summaries, admin form).
 */
export const LEVEL_GROUPS: LevelGroup[] = [
  {
    key: "school",
    label: "School",
    options: [
      lvl("nursery_kg", "Nursery / KG", "Nursery/KG"),
      lvl("c1", "Class 1"),
      lvl("c2", "Class 2"),
      lvl("c3", "Class 3"),
      lvl("c4", "Class 4"),
      lvl("c5", "Class 5"),
      lvl("c6", "Class 6"),
      lvl("c7", "Class 7"),
      lvl("c8", "Class 8"),
      lvl("c9", "Class 9"),
      lvl("c10", "Class 10"),
      lvl("c11", "Class 11"),
      lvl("c12", "Class 12"),
    ],
  },
  {
    key: "college",
    label: "College",
    options: [
      lvl("bcom", "B.Com"),
      lvl("ba", "BA"),
      lvl("bsc_nonmed", "B.Sc Non-Medical", "B.Sc NM"),
      lvl("bsc_med", "B.Sc Medical", "B.Sc Med"),
      lvl("bca", "BCA"),
      lvl("bba", "BBA"),
      lvl("btech", "B.Tech"),
      lvl("nursing", "Nursing (B.Sc / GNM)", "Nursing"),
      lvl("pg", "Postgraduate (MA / M.Sc / M.Com)", "PG"),
    ],
  },
  {
    key: "entrance",
    label: "Entrance exams (after 12th)",
    options: [
      lvl("jee", "JEE (Main / Advanced)", "JEE"),
      lvl("neet", "NEET-UG", "NEET"),
      lvl("cuet", "CUET-UG", "CUET"),
      lvl("nursing_entrance", "Nursing entrance"),
    ],
  },
  {
    key: "govt",
    label: "Government jobs",
    // CR2: merges CR1's central/punjab/railway/defence/teaching groups into one flat list
    // (central and state no longer split apart), plus Banking — kept in its own `section`
    // so it renders as a separate box, but still the same `govt` track (no subject picker).
    options: [
      lvl("upsc", "UPSC (IAS / IPS)", "UPSC"),
      lvl("ssc", "SSC (CGL / CHSL / MTS)", "SSC"),
      lvl("ppsc", "PPSC PCS", "PPSC"),
      lvl("psssb", "PSSSB (Clerk / Patwari / Sr. Assistant)", "PSSSB"),
      lvl("pb_police", "Punjab Police (Constable / SI)", "Punjab Police"),
      lvl("pspcl", "PSPCL / PSTCL"),
      lvl("rrb_ntpc", "RRB NTPC"),
      lvl("rrb_group_d", "RRB Group D"),
      lvl("rrb_alp", "RRB ALP / Technician", "RRB ALP"),
      lvl("agniveer", "Agniveer (Army / Navy / Air Force)", "Agniveer"),
      lvl("nda_cds", "NDA / CDS / AFCAT", "NDA/CDS"),
      lvl("ssc_gd", "SSC GD / CAPF Constable", "SSC GD"),
      lvl("tet", "CTET / PSTET", "CTET/PSTET"),
      lvl("master_cadre", "Master Cadre / Lecturer Cadre", "Master Cadre"),
      lvl("ugc_net", "UGC NET"),
      lvl("bank", "Bank PO / Clerk (IBPS, SBI)", "Bank PO/Clerk", "Banking"),
      lvl("rbi_grade_b", "RBI / NABARD Grade B", "RBI Grade B", "Banking"),
    ],
  },
  {
    key: "abroad",
    label: "Study abroad",
    options: [lvl("ielts", "IELTS"), lvl("pte", "PTE")],
  },
];

/**
 * Splits a group's options into its main (unlabeled) box plus any labeled sub-boxes from
 * `section` (CR2 — currently only "Government jobs" has a "banking" section). Each
 * sub-box is still part of the same group/track; this only affects how TeachingList renders it.
 */
export function sectionsOf(group: LevelGroup): { label: string | null; options: LevelOption[] }[] {
  const main = group.options.filter((o) => !o.section);
  const sectionLabels = Array.from(new Set(group.options.map((o) => o.section).filter((s): s is string => !!s)));
  return [
    { label: null, options: main },
    ...sectionLabels.map((label) => ({ label, options: group.options.filter((o) => o.section === label) })),
  ];
}

export function allLevelKeys(): string[] {
  return LEVEL_GROUPS.flatMap((g) => g.options.map((o) => o.key));
}

export function levelByKey(key: string): LevelOption | undefined {
  for (const group of LEVEL_GROUPS) {
    const option = group.options.find((o) => o.key === key);
    if (option) return option;
  }
  return undefined;
}

/** The group with this *group* key, e.g. "govt" -> the "Government jobs" group. */
export function groupByKey(groupKey: string): LevelGroup | undefined {
  return LEVEL_GROUPS.find((g) => g.key === groupKey);
}

/** The group that owns this *option* key, e.g. "c10" or "jee" -> their parent group. */
export function groupOfLevel(key: string): LevelGroup | undefined {
  return LEVEL_GROUPS.find((g) => g.options.some((o) => o.key === key));
}

/**
 * LEVEL_GROUPS groups whose options already say enough on their own (CR2 §2) — picking
 * "SSC CGL" or "IELTS" doesn't need a paired subject, unlike School/College/Entrance exams.
 * TeachingList skips the subject picker for these, and validateTeachingEntries doesn't
 * require a subject for them either.
 */
export const SUBJECTLESS_GROUPS = new Set(["govt", "abroad"]);

/** Subjects a listing can teach. Grouped for <optgroup>. */
export const SUBJECTS: ConfigGroup[] = [
  {
    group: "School subjects",
    options: [
      { value: "all", label: "All subjects" },
      { value: "maths", label: "Maths" },
      { value: "science", label: "Science" },
      { value: "physics", label: "Physics" },
      { value: "chemistry", label: "Chemistry" },
      { value: "biology", label: "Biology" },
      { value: "english", label: "English" },
      { value: "punjabi", label: "Punjabi" },
      { value: "hindi", label: "Hindi" },
      { value: "sanskrit", label: "Sanskrit" },
      { value: "social-science", label: "Social Science" },
      { value: "history", label: "History" },
      { value: "geography", label: "Geography" },
      { value: "political-science", label: "Political Science" },
      { value: "economics", label: "Economics" },
      { value: "accountancy", label: "Accountancy" },
      { value: "business-studies", label: "Business Studies" },
      { value: "computer", label: "Computer Science" },
      { value: "physical-education", label: "Physical Education" },
      { value: "home-science", label: "Home Science" },
    ],
  },
  {
    group: "Skills and extra classes",
    options: [
      { value: "spoken-english", label: "Spoken English" },
      { value: "handwriting", label: "Handwriting" },
      { value: "abacus", label: "Abacus / Vedic Maths" },
      { value: "coding", label: "Coding" },
      { value: "drawing", label: "Drawing / Fine Arts" },
      { value: "music", label: "Music" },
    ],
  },
  {
    group: "Exam preparation",
    options: [
      { value: "reasoning", label: "Reasoning" },
      { value: "quant", label: "Quantitative Aptitude" },
      { value: "gk", label: "General Knowledge / Current Affairs" },
    ],
  },
];

// Values are checked against SCHOOL_SUBJECT_OPTIONS below ("School subjects" group only) —
// skills like drawing/music live in a separate group and are picked on the Skills tab instead.
const PRE_PRIMARY_SUBJECTS = ["english", "hindi", "punjabi"];
const PRIMARY_SUBJECTS = ["maths", "english", "hindi", "punjabi", "computer", "physical-education"];
const MIDDLE_SUBJECTS = [
  "maths",
  "science",
  "english",
  "hindi",
  "punjabi",
  "sanskrit",
  "social-science",
  "computer",
  "physical-education",
];
const SECONDARY_SUBJECTS = [
  "maths",
  "science",
  "english",
  "hindi",
  "punjabi",
  "sanskrit",
  "social-science",
  "computer",
  "home-science",
  "physical-education",
];
const SENIOR_SECONDARY_SUBJECTS = [
  "english",
  "hindi",
  "punjabi",
  "maths",
  "physics",
  "chemistry",
  "biology",
  "computer",
  "economics",
  "business-studies",
  "accountancy",
  "political-science",
  "history",
  "geography",
  "home-science",
  "physical-education",
];

/**
 * Which "School subjects" (above) are normally taught at each school class level — used to
 * narrow the subject picker on /join and the admin form to a sensible union once a teacher
 * has picked their classes, instead of showing every subject for every class.
 */
export const CLASS_SUBJECTS: Record<string, string[]> = {
  nursery_kg: PRE_PRIMARY_SUBJECTS,
  c1: PRIMARY_SUBJECTS,
  c2: PRIMARY_SUBJECTS,
  c3: PRIMARY_SUBJECTS,
  c4: PRIMARY_SUBJECTS,
  c5: PRIMARY_SUBJECTS,
  c6: MIDDLE_SUBJECTS,
  c7: MIDDLE_SUBJECTS,
  c8: MIDDLE_SUBJECTS,
  c9: SECONDARY_SUBJECTS,
  c10: SECONDARY_SUBJECTS,
  c11: SENIOR_SECONDARY_SUBJECTS,
  c12: SENIOR_SECONDARY_SUBJECTS,
};

const SCHOOL_SUBJECT_OPTIONS = SUBJECTS.find((g) => g.group === "School subjects")!.options;

/** The union of subjects taught across every class picked, in SUBJECTS' display order. */
export function subjectsForClasses(classes: string[]): ConfigOption[] {
  const allowed = new Set(classes.flatMap((c) => CLASS_SUBJECTS[c] ?? []));
  return SCHOOL_SUBJECT_OPTIONS.filter((o) => allowed.has(o.value));
}

/** Education boards. Flat list — the value is the acronym shown to users. */
export const BOARDS: string[] = ["PSEB", "CBSE", "ICSE"];

/** How a listing teaches. Flat list; display phrasing lives in lib/format.ts. */
export const MODES: string[] = ["academy", "home", "online"];

/** Preferred timings on the /request form (Phase 7). Flat list; display phrasing lives in lib/format.ts. */
export const TIMINGS: string[] = ["morning", "afternoon", "evening", "weekends"];

/** Languages a listing can teach in (Phase 8, schema.md §3 `listings.languages`). */
export const LANGUAGES: string[] = ["punjabi", "hindi", "english"];

/** Highest qualification dropdown on /join step 3 (Phase 8, schema.md §3 `listings.qualification_level`). */
export const QUALIFICATIONS: ConfigOption[] = [
  { value: "undergraduate", label: "Undergraduate" },
  { value: "graduate", label: "Graduate" },
  { value: "postgraduate", label: "Postgraduate" },
  { value: "phd", label: "PhD" },
  { value: "diploma", label: "Diploma" },
  { value: "other", label: "Other" },
];

/** Dhuri town and the nearby villages a listing can be based in. Grouped for <optgroup>. */
export const AREAS: ConfigGroup[] = [
  {
    group: "Dhuri",
    options: [{ value: "dhuri-town", label: "Dhuri town" }],
  },
  {
    group: "Nearby villages",
    options: [
      { value: "badshahpur", label: "Badshahpur" },
      { value: "bamal", label: "Bamal" },
      { value: "banbhauri", label: "Banbhauri" },
      { value: "baradwal", label: "Baradwal" },
      { value: "bhasaur", label: "Bhasaur" },
      { value: "ghanaur-khurd", label: "Ghanaur Khurd" },
      { value: "ghanauri-kalan", label: "Ghanauri Kalan" },
      { value: "jhaloor", label: "Jhaloor" },
      { value: "kaheru", label: "Kaheru" },
      { value: "kumbherwal", label: "Kumbherwal" },
      { value: "mullowal", label: "Mullowal" },
      { value: "rajomajra", label: "Rajomajra" },
      { value: "rangian", label: "Rangian" },
      { value: "sekha", label: "Sekha" },
    ],
  },
];

/**
 * "Other village (type name)", offered alongside the AREAS dropdown in the Phase 7/8
 * forms (`/request`, `/join`). Picking it saves free text to `area_other` instead of
 * `area` (schema.md §3, migration 0002) — not wired into the V0 admin form, which only
 * has the `area` column to write to.
 */
export const OTHER_AREA: ConfigOption = { value: "other", label: "Other village (type name)" };
