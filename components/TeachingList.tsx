"use client";

import { useState } from "react";
import {
  GOVT_SUBGROUPS,
  LEVEL_GROUPS,
  SUBJECTLESS_GROUPS,
  SUBJECTS,
  groupByKey,
  sectionsOf,
  subjectsForClasses,
} from "@/lib/config";
import { levelsSummary, subjectLabel } from "@/lib/format";
import type { TeachingEntry, TeachingTrack } from "@/lib/types";
import CheckboxToggle from "./CheckboxToggle";
import ChipToggle from "./ChipToggle";
import SubjectPicker from "./SubjectPicker";

const SCHOOL_GROUP = LEVEL_GROUPS.find((g) => g.key === "school")!;
const SCHOOL_OPTIONS = SCHOOL_GROUP.options;
// The other LEVEL_GROUPS (college, entrance, govt, abroad) — each gets the same
// "pick options as chips" panel as School used to be the only one to get, paired with a
// subject picker except where SUBJECTLESS_GROUPS says the option already says enough (CR2).
const OTHER_LEVEL_GROUPS = LEVEL_GROUPS.filter((g) => g.key !== "school");
const EXAM_PREP_SUBJECTS = SUBJECTS.find((g) => g.group === "Exam preparation")!.options;
const SKILL_SUBJECTS = SUBJECTS.find((g) => g.group === "Skills and extra classes")!.options;

// Every subject-bearing non-school LEVEL_GROUPS track (College, Entrance exams) shares one
// generic subject pool — academic subjects (a JEE tutor needs Physics/Maths) plus
// exam-prep ones — since CR1 doesn't define per-group subject lists. Government jobs and
// Study abroad don't get a subject picker at all (CR2 §2, SUBJECTLESS_GROUPS).
const OTHER_SUBJECT_POOL = [...subjectsForClasses(SCHOOL_OPTIONS.map((o) => o.key)), ...EXAM_PREP_SUBJECTS];

const TABS: { track: TeachingTrack; label: string }[] = [
  ...LEVEL_GROUPS.map((g) => ({ track: g.key as TeachingTrack, label: g.label })),
  { track: "skill", label: "Skills and activities" },
];

function entrySummary(entry: TeachingEntry): string {
  if (entry.track === "skill") {
    return `Skills: ${entry.subjects.map(subjectLabel).join(", ") || "No subjects"}`;
  }
  const group = groupByKey(entry.track);
  const prefix = group ? group.label : entry.track;
  const levels = levelsSummary(entry.classes);
  if (SUBJECTLESS_GROUPS.has(entry.track)) return `${prefix}: ${levels}`;
  const subjects = entry.subjects.map(subjectLabel).join(", ") || "No subjects";
  return `${prefix}: ${levels} — ${subjects}`;
}

function toggleValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

type PendingSelection = { classes: string[]; subjects: string[] };
const EMPTY_SELECTION: PendingSelection = { classes: [], subjects: [] };

/**
 * Shared "add to teaching list" component (app_flow.md J2; schema.md §3 `teaching_entries`).
 * Used by /join (P8.3) and the admin listing form (P8.8). Each tab keeps its own unfinished
 * selection in local state so switching tabs doesn't lose it — only finished entries live in
 * the `entries` prop, which is what's persisted (draft localStorage, or the admin form state).
 *
 * One tab per `lib/config.ts` LEVEL_GROUPS group (school, college, entrance, govt, abroad),
 * plus Skills — 6 tabs total (CR2 collapsed CR1's 10 groups/11 tabs down to this), so the
 * tab strip scrolls horizontally rather than trying to fit as equal-width buttons.
 */
export default function TeachingList({
  entries,
  onChange,
  simplifiedGovt = false,
}: {
  entries: TeachingEntry[];
  onChange: (entries: TeachingEntry[]) => void;
  /**
   * CR4: /join's Government-jobs tab shows one toggle button per GOVT_SUBGROUPS entry instead
   * of the detailed per-option chips — picking one tags every option key it covers. The admin
   * form leaves this false, keeping the detailed chips so a listing can be narrowed further.
   */
  simplifiedGovt?: boolean;
}) {
  const [tab, setTab] = useState<TeachingTrack>("school");
  const [error, setError] = useState<string | null>(null);

  const [schoolClasses, setSchoolClasses] = useState<string[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<string[]>([]);
  const [rangeFrom, setRangeFrom] = useState(SCHOOL_OPTIONS[0].key);
  const [rangeTo, setRangeTo] = useState(SCHOOL_OPTIONS[0].key);

  const [otherSelections, setOtherSelections] = useState<Record<string, PendingSelection>>({});
  const [skillSubjects, setSkillSubjects] = useState<string[]>([]);

  // Narrows live as classes are (de)selected — e.g. picking Class 1 to 8 offers Maths/English/
  // Science/... but not Physics/Economics, which only show once an 11 or 12 is picked too.
  const schoolSubjectPool = subjectsForClasses(schoolClasses);

  function addEntry(entry: TeachingEntry) {
    onChange([...entries, entry]);
    setError(null);
  }

  function removeEntry(index: number) {
    onChange(entries.filter((_, i) => i !== index));
  }

  function toggleSchoolClass(value: string) {
    setSchoolClasses((current) => {
      const next = toggleValue(current, value);
      const pool = new Set(subjectsForClasses(next).map((o) => o.value));
      setSchoolSubjects((subjects) => subjects.filter((s) => pool.has(s)));
      return next;
    });
  }

  /** "Select range" helper (CR1 §7): bulk-adds a contiguous span of school classes to the chip picker above, in addition to whatever's already ticked. */
  function applySchoolRange() {
    const fromIndex = SCHOOL_OPTIONS.findIndex((o) => o.key === rangeFrom);
    const toIndex = SCHOOL_OPTIONS.findIndex((o) => o.key === rangeTo);
    const [lo, hi] = fromIndex <= toIndex ? [fromIndex, toIndex] : [toIndex, fromIndex];
    const span = SCHOOL_OPTIONS.slice(lo, hi + 1).map((o) => o.key);
    const next = Array.from(new Set([...schoolClasses, ...span]));
    setSchoolClasses(next);
    const pool = new Set(subjectsForClasses(next).map((o) => o.value));
    setSchoolSubjects((subjects) => subjects.filter((s) => pool.has(s)));
  }

  function addSchool() {
    if (schoolClasses.length === 0) return setError("Choose at least one class.");
    if (schoolSubjects.length === 0) return setError("Choose at least one subject.");
    const orderedClasses = SCHOOL_OPTIONS.filter((o) => schoolClasses.includes(o.key)).map((o) => o.key);
    addEntry({ track: "school", classes: orderedClasses, subjects: schoolSubjects });
    setSchoolClasses([]);
    setSchoolSubjects([]);
  }

  function otherSelection(track: TeachingTrack): PendingSelection {
    return otherSelections[track] ?? EMPTY_SELECTION;
  }

  function toggleOtherClass(track: TeachingTrack, key: string) {
    setOtherSelections((current) => ({
      ...current,
      [track]: { ...otherSelection(track), classes: toggleValue(otherSelection(track).classes, key) },
    }));
  }

  function setOtherSubjects(track: TeachingTrack, subjects: string[]) {
    setOtherSelections((current) => ({ ...current, [track]: { ...otherSelection(track), subjects } }));
  }

  /** CR4: toggles every option key in a GOVT_SUBGROUPS button together, not one at a time. */
  function toggleGovtSubgroup(optionKeys: string[]) {
    setOtherSelections((current) => {
      const selection = otherSelection("govt" as TeachingTrack);
      const allSelected = optionKeys.every((k) => selection.classes.includes(k));
      const classes = allSelected
        ? selection.classes.filter((k) => !optionKeys.includes(k))
        : Array.from(new Set([...selection.classes, ...optionKeys]));
      return { ...current, govt: { ...selection, classes } };
    });
  }

  function addOther(track: TeachingTrack) {
    const group = groupByKey(track)!;
    const selection = otherSelection(track);
    if (selection.classes.length === 0) return setError(`Choose at least one option for ${group.label}.`);
    if (!SUBJECTLESS_GROUPS.has(track) && selection.subjects.length === 0) {
      return setError("Choose at least one subject.");
    }
    const ordered = group.options.filter((o) => selection.classes.includes(o.key)).map((o) => o.key);
    const subjects = SUBJECTLESS_GROUPS.has(track) ? [] : selection.subjects;
    addEntry({ track, classes: ordered, subjects });
    setOtherSelections((current) => ({ ...current, [track]: EMPTY_SELECTION }));
  }

  function addSkill() {
    if (skillSubjects.length === 0) return setError("Choose at least one subject.");
    addEntry({ track: "skill", classes: [], subjects: skillSubjects });
    setSkillSubjects([]);
  }

  return (
    <div className="flex flex-col gap-4">
      {entries.length > 0 && (
        <div>
          <span className="text-[15px] font-semibold text-ink">Your teaching list</span>
          <ul className="mt-1 flex flex-col gap-1.5">
            {entries.map((entry, i) => (
              <li
                key={`${entry.track}-${i}`}
                className="flex min-h-[54px] items-center justify-between gap-3 rounded-md border-[1.5px] border-line bg-white px-4 py-2 text-[14px] text-ink"
              >
                <span>{entrySummary(entry)}</span>
                <button
                  type="button"
                  onClick={() => removeEntry(i)}
                  className="shrink-0 text-[14px] font-semibold text-danger underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div
        className="flex gap-1.5 overflow-x-auto rounded-[14px] border-[1.5px] border-line bg-white p-1.5"
        role="tablist"
      >
        {TABS.map(({ track, label }) => (
          <button
            key={track}
            type="button"
            role="tab"
            aria-selected={tab === track}
            onClick={() => {
              setTab(track);
              setError(null);
            }}
            className={`h-[46px] shrink-0 whitespace-nowrap rounded-[10px] px-3 text-[14px] font-bold ${
              tab === track ? "bg-blue-700 text-white" : "text-blue-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-[16px] bg-bg p-4">
        <h3 className="text-[15px] font-bold text-ink">Add to teaching list</h3>

        {tab === "school" && (
          <div className="mt-3 flex flex-col gap-3">
            <div>
              <span className="text-[14px] text-ink-2">
                Classes — pick any combination, e.g. Class 1 to 8, or just 9 and 11
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SCHOOL_OPTIONS.map((o) => (
                  <ChipToggle
                    key={o.key}
                    label={o.label}
                    selected={schoolClasses.includes(o.key)}
                    onClick={() => toggleSchoolClass(o.key)}
                  />
                ))}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13px] text-ink-2">
                <span>Select range</span>
                <select
                  value={rangeFrom}
                  onChange={(e) => setRangeFrom(e.target.value)}
                  className="h-9 rounded-md border-[1.5px] border-line bg-white px-2 text-[13px] text-ink"
                >
                  {SCHOOL_OPTIONS.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.short}
                    </option>
                  ))}
                </select>
                <span>to</span>
                <select
                  value={rangeTo}
                  onChange={(e) => setRangeTo(e.target.value)}
                  className="h-9 rounded-md border-[1.5px] border-line bg-white px-2 text-[13px] text-ink"
                >
                  {SCHOOL_OPTIONS.map((o) => (
                    <option key={o.key} value={o.key}>
                      {o.short}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={applySchoolRange}
                  className="h-9 rounded-md border-[1.5px] border-line bg-white px-3 text-[13px] font-bold text-blue-700"
                >
                  Add range
                </button>
              </div>
            </div>
            <div>
              <span className="text-[14px] text-ink-2">Subjects</span>
              <div className="mt-1.5">
                <SubjectPicker
                  pool={schoolSubjectPool}
                  selected={schoolSubjects}
                  onChange={setSchoolSubjects}
                  emptyHint="Choose at least one class above to see the subjects taught there."
                />
              </div>
            </div>
            <button
              type="button"
              onClick={addSchool}
              className="h-[46px] rounded-md border-[1.5px] border-line bg-white text-[14px] font-bold text-blue-700"
            >
              Add to teaching list
            </button>
          </div>
        )}

        {OTHER_LEVEL_GROUPS.map(
          (group) =>
            tab === group.key && (
              <div key={group.key} className="mt-3 flex flex-col gap-3">
                {group.key === "govt" && simplifiedGovt ? (
                  <div>
                    <span className="text-[14px] text-ink-2">Pick every one that applies</span>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {GOVT_SUBGROUPS.map((subgroup) => (
                        <CheckboxToggle
                          key={subgroup.key}
                          label={subgroup.label}
                          selected={subgroup.optionKeys.every((k) =>
                            otherSelection("govt" as TeachingTrack).classes.includes(k),
                          )}
                          onChange={() => toggleGovtSubgroup(subgroup.optionKeys)}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  sectionsOf(group).map((section) => (
                    <div key={section.label ?? "main"}>
                      <span className="text-[14px] text-ink-2">
                        {section.label ? section.label : "Pick as many as you teach for"}
                      </span>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {section.options.map((o) => (
                          <ChipToggle
                            key={o.key}
                            label={o.label}
                            selected={otherSelection(group.key as TeachingTrack).classes.includes(o.key)}
                            onClick={() => toggleOtherClass(group.key as TeachingTrack, o.key)}
                          />
                        ))}
                      </div>
                    </div>
                  ))
                )}
                {!SUBJECTLESS_GROUPS.has(group.key) && (
                  <div>
                    <span className="text-[14px] text-ink-2">Subjects</span>
                    <div className="mt-1.5">
                      <SubjectPicker
                        pool={OTHER_SUBJECT_POOL}
                        selected={otherSelection(group.key as TeachingTrack).subjects}
                        onChange={(next) => setOtherSubjects(group.key as TeachingTrack, next)}
                      />
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => addOther(group.key as TeachingTrack)}
                  className="h-[46px] rounded-md border-[1.5px] border-line bg-white text-[14px] font-bold text-blue-700"
                >
                  Add to teaching list
                </button>
              </div>
            ),
        )}

        {tab === "skill" && (
          <div className="mt-3 flex flex-col gap-3">
            <SubjectPicker pool={SKILL_SUBJECTS} selected={skillSubjects} onChange={setSkillSubjects} />
            <button
              type="button"
              onClick={addSkill}
              className="h-[46px] rounded-md border-[1.5px] border-line bg-white text-[14px] font-bold text-blue-700"
            >
              Add to teaching list
            </button>
          </div>
        )}

        {error && <p className="mt-2 text-[14px] text-danger">{error}</p>}
      </div>
    </div>
  );
}
