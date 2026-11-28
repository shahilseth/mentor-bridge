import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ago,
  daysSince,
  feeText,
  intl,
  isStale,
  areaLabel,
  levelsGrouped,
  levelsSummary,
  modeLabel,
  posterUrl,
  posterWhatsappMessage,
  qrTargetUrl,
  requestOutreachMessage,
  requestSummary,
  requestWhatsappMessage,
  slugify,
  subjectLabel,
  telUrl,
  timingLabel,
  waUrlForNumber,
  whatsappMessage,
  whatsappUrl,
} from "./format";

describe("feeText", () => {
  it("shows a range when both fees are set", () => {
    expect(feeText(800, 1500)).toBe("₹800 to ₹1,500 a month");
  });

  it("shows a single amount when only one fee is set", () => {
    expect(feeText(800, null)).toBe("₹800 a month");
    expect(feeText(null, 1500)).toBe("₹1,500 a month");
  });

  it("falls back to 'Fee on request' when neither is set", () => {
    expect(feeText(null, null)).toBe("Fee on request");
  });
});

describe("levelsSummary", () => {
  it("collapses a continuous run of school classes into a range", () => {
    expect(levelsSummary(["c9", "c10", "c11", "c12"])).toBe("Class 9–12");
  });

  it("collapses nursery_kg plus a run of classes, keeping the short start label", () => {
    expect(levelsSummary(["nursery_kg", "c1", "c2", "c3", "c4", "c5"])).toBe("Nursery/KG–Class 5");
  });

  it("lists non-continuous school classes as separate segments", () => {
    expect(levelsSummary(["c6", "c8", "c10"])).toBe("Class 6 · Class 8 · Class 10");
  });

  it("appends other groups' short labels in config order after the school range", () => {
    expect(levelsSummary(["c9", "c10", "c11", "c12", "jee", "pb_police"])).toBe("Class 9–12 · JEE · Punjab Police");
  });

  it("joins options from the same non-school group individually", () => {
    expect(levelsSummary(["jee", "neet"])).toBe("JEE · NEET");
  });

  it("returns an empty string for no classes", () => {
    expect(levelsSummary([])).toBe("");
  });
});

describe("levelsGrouped", () => {
  it("groups full labels under their group headings, skipping empty groups", () => {
    expect(levelsGrouped(["c9", "c10", "jee", "pb_police"])).toEqual([
      { group: "School", labels: ["Class 9", "Class 10"] },
      { group: "Entrance exams (after 12th)", labels: ["JEE (Main / Advanced)"] },
      { group: "Government jobs", labels: ["Punjab Police (Constable / SI)"] },
    ]);
  });

  it("returns an empty array for no classes", () => {
    expect(levelsGrouped([])).toEqual([]);
  });
});

describe("modeLabel", () => {
  it("maps known modes to their display word", () => {
    expect(modeLabel("academy")).toBe("academy");
    expect(modeLabel("home")).toBe("home tuition");
    expect(modeLabel("online")).toBe("online");
  });

  it("falls back to the raw value for an unknown mode", () => {
    expect(modeLabel("carrier-pigeon")).toBe("carrier-pigeon");
  });
});

describe("timingLabel", () => {
  it("maps known timings to their display word", () => {
    expect(timingLabel("morning")).toBe("Morning");
    expect(timingLabel("afternoon")).toBe("Afternoon");
    expect(timingLabel("evening")).toBe("Evening");
    expect(timingLabel("weekends")).toBe("Weekends");
  });

  it("falls back to the raw value for an unknown timing", () => {
    expect(timingLabel("midnight")).toBe("midnight");
  });
});

describe("subjectLabel", () => {
  it("maps a stored value to its display label", () => {
    expect(subjectLabel("maths")).toBe("Maths");
    expect(subjectLabel("spoken-english")).toBe("Spoken English");
  });

  it("falls back to the raw value for an unknown subject", () => {
    expect(subjectLabel("made-up")).toBe("made-up");
  });
});

describe("ago and isStale", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("describes recent dates in days", () => {
    expect(ago(new Date("2026-10-29T00:00:00Z"))).toBe("today");
    expect(ago(new Date("2026-10-28T00:00:00Z"))).toBe("1 day ago");
    expect(ago(new Date("2026-10-26T00:00:00Z"))).toBe("3 days ago");
  });

  it("switches to months and years for older dates", () => {
    expect(ago(new Date("2026-08-29T00:00:00Z"))).toBe("2 months ago");
    expect(ago(new Date("2024-10-29T00:00:00Z"))).toBe("2 years ago");
  });

  it("treats a never-verified listing as stale", () => {
    expect(isStale(null)).toBe(true);
  });

  it("is not stale within STALE_AFTER_DAYS", () => {
    expect(isStale(new Date("2026-10-01T00:00:00Z").toISOString())).toBe(false);
  });

  it("is stale past STALE_AFTER_DAYS", () => {
    expect(isStale(new Date("2026-08-01T00:00:00Z").toISOString())).toBe(true);
  });

  it("daysSince counts whole days, for the admin dashboard's raw day count", () => {
    expect(daysSince(new Date("2026-08-16T00:00:00Z"))).toBe(74);
  });
});

describe("intl", () => {
  it("prefixes a 10-digit phone with the country code", () => {
    expect(intl("9988776655")).toBe("919988776655");
  });

  it("strips any non-digits defensively", () => {
    expect(intl("99887 76655")).toBe("919988776655");
  });
});

describe("whatsappMessage, whatsappUrl, telUrl", () => {
  it("includes the ref code in the message", () => {
    expect(whatsappMessage("D12")).toContain("D12");
  });

  it("builds a wa.me URL with the encoded message", () => {
    const url = whatsappUrl("9988776655", "Hi there");
    expect(url).toBe("https://wa.me/919988776655?text=Hi%20there");
  });

  it("builds a tel: URL", () => {
    expect(telUrl("9988776655")).toBe("tel:+919988776655");
  });
});

describe("waUrlForNumber", () => {
  it("builds a wa.me URL without adding a country-code prefix", () => {
    expect(waUrlForNumber("919988776655", "Hi there")).toBe("https://wa.me/919988776655?text=Hi%20there");
  });
});

describe("qrTargetUrl (CR5)", () => {
  it("tags the listing URL with ?src=qr", () => {
    expect(qrTargetUrl("sample-teacher")).toBe("http://localhost:3000/t/sample-teacher?src=qr");
  });
});

describe("posterUrl (CR5)", () => {
  it("points at the listing's /poster page", () => {
    expect(posterUrl("sample-teacher")).toBe("http://localhost:3000/t/sample-teacher/poster");
  });
});

describe("posterWhatsappMessage (CR5)", () => {
  it("includes the poster link", () => {
    expect(posterWhatsappMessage("http://localhost:3000/t/sample-teacher/poster")).toContain(
      "http://localhost:3000/t/sample-teacher/poster",
    );
  });
});

describe("areaLabel", () => {
  it("maps a stored area value to its display label", () => {
    expect(areaLabel("dhuri-town", null)).toBe("Dhuri town");
  });

  it("prefers the free-text village name when given", () => {
    expect(areaLabel("other", "Mohabbatpur")).toBe("Mohabbatpur");
  });

  it("falls back to an empty string when neither is set", () => {
    expect(areaLabel(null, null)).toBe("");
  });
});

describe("requestSummary and requestWhatsappMessage", () => {
  it("lists class, subjects, mode and area in plain English", () => {
    expect(
      requestSummary({
        classValue: "c10",
        subjects: ["maths", "science"],
        allSubjects: false,
        mode: "home",
        area: "dhuri-town",
        areaOther: null,
      }),
    ).toBe("Class 10, Maths, Science, home tuition, Dhuri town");
  });

  it("falls back to plain-English defaults for unset fields", () => {
    expect(
      requestSummary({
        classValue: null,
        subjects: [],
        allSubjects: true,
        mode: null,
        area: null,
        areaOther: null,
      }),
    ).toBe("any class, all subjects, any mode, any area");
  });

  it("includes the ref code and summary in the WhatsApp message", () => {
    const message = requestWhatsappMessage("R5", "Class 10, Maths, home tuition, Dhuri town");
    expect(message).toContain("R5");
    expect(message).toContain("Class 10, Maths, home tuition, Dhuri town");
  });
});

describe("requestOutreachMessage", () => {
  it("includes the ref code, summary and the parent's name and number when share_number_consent is given", () => {
    const message = requestOutreachMessage("R5", "Class 10, Maths, Dhuri town", "Sample Parent", "9988776655");
    expect(message).toContain("R5");
    expect(message).toContain("Class 10, Maths, Dhuri town");
    expect(message).toContain("Sample Parent");
    expect(message).toContain("9988776655");
  });

  it("omits the phone number when it's null (admin hasn't ticked share_number_consent)", () => {
    const message = requestOutreachMessage("R5", "Class 10, Maths, Dhuri town", "Sample Parent", null);
    expect(message).toContain("Sample Parent");
    expect(message).not.toContain("9988776655");
  });
});

describe("slugify", () => {
  it("lowercases and hyphenates a name", () => {
    expect(slugify("Sharma Maths Classes")).toBe("sharma-maths-classes");
  });

  it("strips punctuation and collapses repeated separators", () => {
    expect(slugify("R.K. Sharma's Academy!!")).toBe("r-k-sharma-s-academy");
  });

  it("trims leading and trailing hyphens", () => {
    expect(slugify("  --Dhuri Tutors--  ")).toBe("dhuri-tutors");
  });
});
