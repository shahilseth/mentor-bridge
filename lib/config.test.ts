import { describe, expect, it } from "vitest";
import {
  GOVT_SUBGROUPS,
  LEVEL_GROUPS,
  allLevelKeys,
  groupByKey,
  groupOfLevel,
  levelByKey,
  optionKeysForGroupKey,
  sectionsOf,
  subgroupByKey,
  subgroupOfOption,
} from "./config";

describe("LEVEL_GROUPS", () => {
  it("has a unique key for every option across every group", () => {
    const keys = allLevelKeys();
    expect(keys.length).toBe(new Set(keys).size);
  });

  it("has a unique key for every group", () => {
    const groupKeys = LEVEL_GROUPS.map((g) => g.key);
    expect(groupKeys.length).toBe(new Set(groupKeys).size);
  });

  it("has no option key that collides with a group key", () => {
    const groupKeys = new Set(LEVEL_GROUPS.map((g) => g.key));
    for (const key of allLevelKeys()) {
      expect(groupKeys.has(key)).toBe(false);
    }
  });
});

describe("levelByKey", () => {
  it("finds an option by its key", () => {
    expect(levelByKey("c10")?.label).toBe("Class 10");
  });

  it("returns undefined for an unknown key", () => {
    expect(levelByKey("made-up")).toBeUndefined();
  });
});

describe("groupByKey", () => {
  it("finds a group by its own key", () => {
    expect(groupByKey("govt")?.label).toBe("Government jobs");
  });

  it("returns undefined for an unknown group key", () => {
    expect(groupByKey("made-up")).toBeUndefined();
  });
});

describe("groupOfLevel", () => {
  it("finds the group that owns an option key", () => {
    expect(groupOfLevel("pb_police")?.key).toBe("govt");
    expect(groupOfLevel("c10")?.key).toBe("school");
  });

  it("returns undefined for an unknown option key", () => {
    expect(groupOfLevel("made-up")).toBeUndefined();
  });
});

describe("sectionsOf", () => {
  it("CR4: splits govt into its 6 GOVT_SUBGROUPS sections, with no unlabeled main box", () => {
    const govt = LEVEL_GROUPS.find((g) => g.key === "govt")!;
    const sections = sectionsOf(govt);
    expect(sections.some((s) => s.label === null)).toBe(false);
    const banking = sections.find((s) => s.label === "Banking / Insurance")!;
    expect(banking.options.map((o) => o.key)).toEqual(["bank", "rbi_grade_b", "insurance"]);
    const punjab = sections.find((s) => s.label === "Punjab Based")!;
    expect(punjab.options.map((o) => o.key)).toEqual(["psssb", "pb_police", "pspcl"]);
  });

  it("returns just the main section for a group with no sections", () => {
    const school = LEVEL_GROUPS.find((g) => g.key === "school")!;
    expect(sectionsOf(school)).toEqual([{ label: null, options: school.options }]);
  });
});

describe("GOVT_SUBGROUPS (CR4)", () => {
  it("has a unique key for every subgroup", () => {
    const keys = GOVT_SUBGROUPS.map((s) => s.key);
    expect(keys.length).toBe(new Set(keys).size);
  });

  it("covers every govt option exactly once — no option missing a button, none in two", () => {
    const govt = LEVEL_GROUPS.find((g) => g.key === "govt")!;
    const allSubgroupKeys = GOVT_SUBGROUPS.flatMap((s) => s.optionKeys);
    expect(allSubgroupKeys.length).toBe(new Set(allSubgroupKeys).size);
    expect(new Set(allSubgroupKeys)).toEqual(new Set(govt.options.map((o) => o.key)));
  });

  it("Punjab Based bundles psssb, pb_police and pspcl together", () => {
    expect(subgroupByKey("gov_punjab")?.optionKeys).toEqual(["psssb", "pb_police", "pspcl"]);
  });

  it("subgroupOfOption finds the right button for a govt option, undefined for a non-govt one", () => {
    expect(subgroupOfOption("agniveer")?.key).toBe("gov_army");
    expect(subgroupOfOption("c10")).toBeUndefined();
  });
});

describe("optionKeysForGroupKey (CR4)", () => {
  it("resolves a top-level LEVEL_GROUPS group", () => {
    expect(optionKeysForGroupKey("school")).toEqual(LEVEL_GROUPS.find((g) => g.key === "school")!.options.map((o) => o.key));
  });

  it("resolves a GOVT_SUBGROUPS subgroup", () => {
    expect(optionKeysForGroupKey("gov_rrb")).toEqual(["rrb_ntpc", "rrb_group_d", "rrb_alp"]);
  });

  it("returns undefined for an unknown key", () => {
    expect(optionKeysForGroupKey("made-up")).toBeUndefined();
  });
});
