import { describe, expect, it } from "vitest";
import {
  calculatePayoutAmounts,
  getDefaultPaidPlaces,
  getPayoutRows,
  normalizePayoutRows,
  rebalancePayoutRows,
} from "@/lib/tournamentPayouts";

describe("tournament payout helpers", () => {
  it("uses the requested home-game thresholds for small fields", () => {
    expect(getDefaultPaidPlaces(4)).toBe(1);
    expect(getDefaultPaidPlaces(5)).toBe(2);
    expect(getDefaultPaidPlaces(7)).toBe(2);
    expect(getDefaultPaidPlaces(8)).toBe(3);
  });

  it("offers a 70/30 home split and a classic 65/35 split", () => {
    expect(getPayoutRows(5, "home").map((row) => row.percentage)).toEqual([
      70, 30,
    ]);
    expect(getPayoutRows(5, "standard").map((row) => row.percentage)).toEqual([
      65, 35,
    ]);
  });

  it("uses winner-take-all for a home tournament with four players", () => {
    expect(getPayoutRows(4, "home")).toEqual([{ place: 1, percentage: 100 }]);
  });

  it("automatically complements a two-place payout split", () => {
    const rows = [
      { place: 1, percentage: 70 },
      { place: 2, percentage: 30 },
    ];

    expect(
      rebalancePayoutRows(rows, 0, 75).map((row) => row.percentage),
    ).toEqual([75, 25]);
    expect(
      rebalancePayoutRows(rows, 1, 25).map((row) => row.percentage),
    ).toEqual([75, 25]);
  });

  it("redistributes the remaining share proportionally across a larger payout grid", () => {
    const rows = [
      { place: 1, percentage: 50 },
      { place: 2, percentage: 30 },
      { place: 3, percentage: 20 },
    ];

    const balanced = rebalancePayoutRows(rows, 0, 60);
    expect(balanced.map((row) => row.percentage)).toEqual([60, 24, 16]);
    expect(balanced.reduce((total, row) => total + row.percentage, 0)).toBe(
      100,
    );
  });

  it("redistributes a removed place across the remaining payout rows", () => {
    const rows = normalizePayoutRows([
      { place: 1, percentage: 30 },
      { place: 2, percentage: 20 },
    ]);

    expect(rows.map((row) => row.percentage)).toEqual([60, 40]);
  });

  it("allocates rounding remainder to first place when the split is 100%", () => {
    const rows = [
      { place: 1, percentage: 70 },
      { place: 2, percentage: 30 },
    ];
    expect(calculatePayoutAmounts(625, rows)).toEqual([438, 187]);
    expect(calculatePayoutAmounts(100, rows).reduce((a, b) => a + b, 0)).toBe(
      100,
    );
  });

  it("does not conceal an incomplete or over-allocated custom split", () => {
    expect(
      calculatePayoutAmounts(1000, [
        { place: 1, percentage: 50 },
        { place: 2, percentage: 30 },
      ]),
    ).toEqual([500, 300]);
    expect(
      calculatePayoutAmounts(1000, [
        { place: 1, percentage: 80 },
        { place: 2, percentage: 40 },
      ]),
    ).toEqual([800, 400]);
  });
});
