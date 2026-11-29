import { describe, expect, it } from "vitest";
import {
  durationLabel,
  meanNagGapHours,
  feedLine,
  formatInitiative,
  formatPoints,
  leaderboard,
  monthLabel,
  relativeTime,
  returnLabel,
} from "../src/format";
import { feedEntry, makeState } from "./fake-hass";

const now = new Date("2026-11-28T12:00:00Z");

describe("relativeTime", () => {
  it("formats past, future and now", () => {
    expect(relativeTime("2026-12-01T12:00:00Z", now)).toBe("in 3 days");
    expect(relativeTime("2026-11-28T10:00:00Z", now)).toBe("2 hours ago");
    expect(relativeTime("2026-11-28T11:59:50Z", now)).toBe("just now");
    expect(relativeTime("2026-11-28T11:55:00Z", now)).toBe("5 minutes ago");
  });
});

describe("numbers", () => {
  it("formatPoints", () => {
    expect(formatPoints(36)).toBe("36");
    expect(formatPoints(15.5)).toBe("15.5");
    expect(formatPoints(0.004)).toBe("0");
  });
  it("formatInitiative", () => {
    expect(formatInitiative(5)).toBe("+5");
    expect(formatInitiative(-1.5)).toBe("−1.5");
    expect(formatInitiative(0)).toBe("0");
  });
});

describe("leaderboard", () => {
  it("sorts desc and includes missing participants at 0", () => {
    const s = makeState();
    expect(leaderboard(s, "points")).toEqual([
      { id: "person.bob", name: "Bob", value: 40 },
      { id: "person.ann", name: "Ann", value: 36 },
    ]);
    expect(leaderboard(s, "initiative")).toEqual([
      { id: "person.ann", name: "Ann", value: 2 },
      { id: "person.bob", name: "Bob", value: 0 },
    ]);
  });
});

describe("labels", () => {
  it("monthLabel", () => {
    expect(monthLabel("2026-11")).toBe("November 2026");
    expect(monthLabel("2027-01")).toBe("January 2027");
  });
  it("returnLabel", () => {
    expect(returnLabel("1d")).toBe("1 day");
    expect(returnLabel("3d")).toBe("3 days");
    expect(returnLabel("1w")).toBe("1 week");
    expect(returnLabel("after_parent", "Load washing machine")).toBe("After next Load washing machine");
  });
});

describe("feedLine", () => {
  const names = { "person.ann": "Ann", "person.bob": "Bob" };
  it("timed completion done together names everyone", () => {
    const data = { points: 55, minutes: 25, members: { "person.ann": { points: 30 }, "person.bob": { points: 25 } } };
    expect(feedLine(feedEntry({ kind: "chore_completed", data }), names)).toBe("Ann & Bob completed Bathroom in 25 min (+55 pts)");
  });
  it("covers every kind", () => {
    expect(feedLine(feedEntry({ kind: "chore_completed", data: { points: 30, initiative: 1 } }), names)).toBe(
      "Ann completed Bathroom (+30 pts)",
    );
    expect(feedLine(feedEntry({ kind: "chore_impossible", data: { reason: "no clean sheets", returns: "3d" } }), names)).toBe(
      "Ann marked Bathroom as impossible: no clean sheets",
    );
    expect(feedLine(feedEntry({ kind: "chore_impossible", data: { reason: null, returns: "3d" } }), names)).toBe(
      "Ann marked Bathroom as impossible",
    );
    expect(feedLine(feedEntry({ kind: "chore_updated", data: { changes: { points: [30, 10] } } }), names)).toBe(
      "Ann changed Bathroom: points 30 → 10",
    );
    expect(feedLine(feedEntry({ kind: "chore_created", data: { points: 30 } }), names)).toBe("Ann created Bathroom");
    expect(feedLine(feedEntry({ kind: "chore_deleted" }), names)).toBe("Ann deleted Bathroom");
    expect(feedLine(feedEntry({ kind: "skip", chore_name: "Dishes" }), names)).toBe("Ann skipped Dishes");
    expect(
      feedLine(
        feedEntry({
          kind: "title_awarded",
          actor: null,
          chore_id: null,
          chore_name: null,
          data: { month: "2026-11", title: "hardest_worker", winners: ["person.ann"], score: 120 },
        }),
        names,
      ),
    ).toBe("Ann is Hardest Worker of November 2026");
    expect(
      feedLine(
        feedEntry({
          kind: "title_awarded",
          actor: null,
          data: { month: "2026-11", title: "most_independent", winners: ["person.ann", "person.bob"], score: 3 },
        }),
        names,
      ),
    ).toBe("Ann & Bob are Most Independent of November 2026");
  });
});

describe("leeway", () => {
  it("formats durations and nag gaps", () => {
    expect(durationLabel(168)).toBe("1 week");
    expect(durationLabel(48)).toBe("2 days");
    expect(durationLabel(24)).toBe("1 day");
    expect(durationLabel(17.3)).toBe("17.3 h");
    expect(meanNagGapHours(168, 0.75)).toBeCloseTo(121.2, 1);
    expect(meanNagGapHours(24, 0.5)).toBeCloseTo(34.6, 1);
  });

  it("feed shows leeway changes as durations", () => {
    const e = feedEntry({ kind: "chore_updated", data: { changes: { leeway: [24, 168] } } });
    expect(feedLine(e, {})).toContain("leeway 1 day → 1 week");
  });
});
