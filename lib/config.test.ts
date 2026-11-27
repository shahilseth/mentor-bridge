import { describe, expect, it } from "vitest";
import { LEVEL_GROUPS, allLevelKeys, groupByKey, groupOfLevel, levelByKey } from "./config";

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
    expect(groupByKey("punjab")?.label).toBe("Punjab govt jobs");
  });

  it("returns undefined for an unknown group key", () => {
    expect(groupByKey("made-up")).toBeUndefined();
  });
});

describe("groupOfLevel", () => {
  it("finds the group that owns an option key", () => {
    expect(groupOfLevel("pb_police")?.key).toBe("punjab");
    expect(groupOfLevel("c10")?.key).toBe("school");
  });

  it("returns undefined for an unknown option key", () => {
    expect(groupOfLevel("made-up")).toBeUndefined();
  });
});
