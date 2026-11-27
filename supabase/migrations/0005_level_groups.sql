-- CR1: the "Class / Exam" dimension is restructured into grouped categories
-- (lib/config.ts LEVEL_GROUPS), replacing the old flat CLASSES list. listings.classes
-- keeps the same text[] column and keys are still just stable strings (now e.g. "c10"
-- instead of "10", "nursery_kg" instead of separate "nursery"/"lkg"/"ukg" keys), so no
-- column change is needed there. teaching_entries.track, however, had a check constraint
-- naming the old 3 tracks (school/exam/skill) — this widens it to one value per
-- LEVEL_GROUPS group, plus "skill" (which has no class/exam dimension at all).
--
-- CR2 (before this migration was ever applied, so edited in place rather than adding a
-- new migration — rules.md §5): collapsed CR1's 10 groups to 6. "govt" replaces and
-- merges the old central/punjab/railway/defence/teaching groups (plus banking, which CR1
-- had broken out on its own) into one track; Banking is still picked under "Government
-- jobs" in the UI, just as a separate box within the same track, not a separate value here.

alter table teaching_entries drop constraint teaching_entries_track_check;

alter table teaching_entries
  add constraint teaching_entries_track_check
  check (track in ('school', 'college', 'entrance', 'govt', 'abroad', 'skill'));
