import Link from "next/link";
import ListingCard from "@/components/ListingCard";
import { AREAS, CITY, LEVEL_GROUPS, MODES, SUBJECTS, groupByKey, groupOfLevel, levelByKey } from "@/lib/config";
import { getLevelCounts, searchListings } from "@/lib/data";
import { modeLabel } from "@/lib/format";
import type { SearchFilters } from "@/lib/types";

export const dynamic = "force-dynamic";

const SUBJECT_OPTIONS = SUBJECTS.flatMap((g) => g.options).filter((o) => o.value !== "all");
const SUBJECT_VALUES = new Set(SUBJECT_OPTIONS.map((o) => o.value));
const AREA_VALUES = new Set(AREAS.flatMap((g) => g.options.map((o) => o.value)));

// design.md §6 "Home and search": "First 4 popular subjects + 'More'".
const POPULAR_SUBJECTS = ["maths", "science", "english", "punjabi"];

// CR1 §4: picking one of these groups means the exam/job implies the subjects, so the
// subject filter no longer applies. School and college keep the subject filter active.
const EXAM_LIKE_GROUP_KEYS = new Set(["entrance", "central", "punjab", "banking", "railway", "defence", "teaching", "abroad"]);

// CR1 §5: the home page's second quick-link row excludes these two.
const QUICK_ROW_EXCLUDED_GROUPS = new Set(["school", "college"]);

function pick(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** A valid `level` param is either a known option key, or "group:<groupKey>" for a known group. */
function parseLevel(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith("group:")) {
    return groupByKey(raw.slice("group:".length)) ? raw : undefined;
  }
  return levelByKey(raw) ? raw : undefined;
}

function levelGroupKey(level: string | undefined): string | undefined {
  if (!level) return undefined;
  if (level.startsWith("group:")) return level.slice("group:".length);
  return groupOfLevel(level)?.key;
}

/** Keeps only values from lib/config.ts lists; unknown values are ignored (rules.md §3). */
function parseFilters(params: Record<string, string | string[] | undefined>): SearchFilters {
  const level = parseLevel(pick(params.level));
  const ignoreSubject = EXAM_LIKE_GROUP_KEYS.has(levelGroupKey(level) ?? "");

  const subjectRaw = pick(params.subject);
  const subject = !ignoreSubject && subjectRaw && SUBJECT_VALUES.has(subjectRaw) ? subjectRaw : undefined;
  const area = pick(params.area);
  const mode = pick(params.mode);
  const q = pick(params.q)?.replace(/[^a-zA-Z0-9 ]/g, "").trim();

  return {
    subject,
    level,
    area: area && AREA_VALUES.has(area) ? area : undefined,
    mode: mode && MODES.includes(mode) ? mode : undefined,
    q: q || undefined,
  };
}

/** A link that keeps every current filter except `subject`, which it sets (or clears). No JS needed. */
function subjectHref(filters: SearchFilters, subject: string | undefined): string {
  const params = new URLSearchParams();
  if (filters.level) params.set("level", filters.level);
  if (filters.area) params.set("area", filters.area);
  if (filters.mode) params.set("mode", filters.mode);
  if (filters.q) params.set("q", filters.q);
  if (subject) params.set("subject", subject);
  const qs = params.toString();
  return qs ? `/?${qs}` : "/";
}

function chipClass(active: boolean): string {
  return `rounded-full border-[1.5px] px-3.5 py-2 text-[14.5px] font-semibold ${
    active ? "border-blue-700 bg-blue-700 text-white" : "border-line bg-white text-ink"
  }`;
}

const selectClass =
  "mt-1 block h-[54px] w-full rounded-md border-[1.5px] border-line bg-white px-4 text-[16px] text-ink focus:border-blue-600 focus:outline-none focus:ring-4 focus:ring-blue-600/15";

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[15px] font-semibold text-ink">{label}</span>
      {children}
    </label>
  );
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [listings, levelCounts] = await Promise.all([searchListings(filters), getLevelCounts()]);
  const hasFilters = Object.values(filters).some(Boolean);
  const otherSubjects = SUBJECT_OPTIONS.filter((o) => !POPULAR_SUBJECTS.includes(o.value));

  // CR1 §4: only options (and groups) with at least one published listing are offered,
  // each showing its count; a group with 2+ visible options also gets an "All <group>" option.
  const visibleGroups = LEVEL_GROUPS.map((group) => ({
    group,
    options: group.options.filter((o) => (levelCounts.optionCounts[o.key] ?? 0) > 0),
  })).filter((g) => g.options.length > 0);

  // CR1 §5: up to 3 groups (excluding school/college) with the most published listings.
  const quickGroups = LEVEL_GROUPS.filter(
    (g) => !QUICK_ROW_EXCLUDED_GROUPS.has(g.key) && (levelCounts.groupCounts[g.key] ?? 0) > 0,
  )
    .sort((a, b) => (levelCounts.groupCounts[b.key] ?? 0) - (levelCounts.groupCounts[a.key] ?? 0))
    .slice(0, 3);

  return (
    <div className="mx-auto max-w-[42rem] px-4 py-6 md:px-6">
      <p className="text-[12.5px] font-bold uppercase tracking-[0.14em] text-blue-600">
        {CITY} and nearby villages
      </p>
      <h1 className="mt-2.5 text-[30px] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink md:text-[40px]">
        Find a tuition teacher near you
      </h1>
      <p className="mt-3 max-w-[40rem] text-[16px] leading-[1.55] text-ink-2">
        Compare fees and timings, then call or WhatsApp the teacher directly.
      </p>

      <div className="mt-5 flex flex-wrap items-start gap-2">
        {POPULAR_SUBJECTS.map((value) => {
          const option = SUBJECT_OPTIONS.find((o) => o.value === value);
          if (!option) return null;
          const active = filters.subject === value;
          return (
            <Link key={value} href={subjectHref(filters, active ? undefined : value)} className={chipClass(active)}>
              {option.label}
            </Link>
          );
        })}
        <details className="group">
          <summary className={`${chipClass(false)} inline-block cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
            More
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {otherSubjects.map((option) => {
              const active = filters.subject === option.value;
              return (
                <Link
                  key={option.value}
                  href={subjectHref(filters, active ? undefined : option.value)}
                  className={chipClass(active)}
                >
                  {option.label}
                </Link>
              );
            })}
          </div>
        </details>
      </div>

      {quickGroups.length > 0 && (
        <div className="mt-2 flex flex-wrap items-start gap-2">
          {quickGroups.map((group) => {
            const value = `group:${group.key}`;
            const active = filters.level === value;
            return (
              <Link key={group.key} href={`/?level=${value}`} className={chipClass(active)}>
                {group.label}
              </Link>
            );
          })}
        </div>
      )}

      <form
        id="filters"
        method="get"
        className="mt-5 scroll-mt-20 rounded-lg border border-line bg-white p-5 shadow-card md:rounded-xl md:p-7"
      >
        <input type="hidden" name="subject" value={filters.subject ?? ""} />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Class / Exam">
            <select name="level" defaultValue={filters.level ?? ""} className={selectClass}>
              <option value="">All classes and exams</option>
              {visibleGroups.map(({ group, options }) => (
                <optgroup key={group.key} label={group.label}>
                  {options.length > 1 && (
                    <option value={`group:${group.key}`}>
                      All {group.label} ({levelCounts.groupCounts[group.key] ?? 0})
                    </option>
                  )}
                  {options.map((option) => (
                    <option key={option.key} value={option.key}>
                      {option.label} ({levelCounts.optionCounts[option.key] ?? 0})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>

          <Field label="Area">
            <select name="area" defaultValue={filters.area ?? ""} className={selectClass}>
              <option value="">All areas</option>
              {AREAS.map((group) => (
                <optgroup key={group.group} label={group.group}>
                  {group.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
        </div>

        <details className="mt-4" open={Boolean(filters.mode || filters.q)}>
          <summary className="cursor-pointer list-none text-[14px] font-semibold text-blue-700 underline [&::-webkit-details-marker]:hidden">
            More filters
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            <Field label="Mode">
              <select name="mode" defaultValue={filters.mode ?? ""} className={selectClass}>
                <option value="">Any mode</option>
                {MODES.map((mode) => (
                  <option key={mode} value={mode}>
                    {modeLabel(mode)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Name">
              <input
                type="text"
                name="q"
                defaultValue={filters.q ?? ""}
                placeholder="Teacher or academy name"
                className={selectClass}
              />
            </Field>
          </div>
        </details>

        <button
          type="submit"
          className="mt-4 h-[54px] w-full rounded-md bg-gradient-to-b from-blue-600 to-blue-700 text-[16px] font-bold text-white shadow-btn active:from-blue-800 active:to-blue-800 active:shadow-none"
        >
          Search
        </button>

        {hasFilters && (
          <Link
            href="/"
            className="mt-3 block text-center text-[15px] font-semibold text-blue-700 underline"
          >
            Clear filters
          </Link>
        )}
      </form>

      <div className="mt-6 flex items-center justify-between">
        <p className="text-[15px] text-ink-2">
          {listings.length} {listings.length === 1 ? "teacher" : "teachers"} found
        </p>
        <a href="#filters" className="text-[14px] font-semibold text-blue-700 underline">
          Filters
        </a>
      </div>

      {listings.length === 0 ? (
        <div className="mt-2 rounded-lg border border-line bg-white p-6 text-center shadow-card md:rounded-xl">
          <p className="text-[15px] text-ink-2">No teachers match these filters yet.</p>
          <Link href="/" className="mt-2 inline-block text-[15px] font-semibold text-blue-700 underline">
            Clear filters
          </Link>
          <p className="mt-4 text-[15px] text-ink-2">
            <Link href="/request" className="font-semibold text-blue-700 underline">
              Can&apos;t find the right teacher? Tell us what you need
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-3.5 flex flex-col gap-3.5">
          {listings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      )}

      {listings.length > 0 && (
        <div className="mt-6 rounded-md border border-tint-2 bg-tint p-4">
          <p className="text-[14.5px] leading-[1.5] text-ink-2">
            Can&apos;t find the right teacher? Tell us what you need and we&apos;ll find one.
          </p>
          <Link
            href="/request"
            className="mt-3 flex h-[54px] items-center justify-center rounded-md bg-gradient-to-b from-blue-600 to-blue-700 text-[16px] font-bold text-white shadow-btn"
          >
            Tell us what you need
          </Link>
        </div>
      )}
    </div>
  );
}
