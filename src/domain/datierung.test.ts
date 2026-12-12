import { expect, test } from "vitest";
import { formatSpan } from "./datierung";

test.each([
  [{ precision: "undatable" }, "nicht datierbar"],
  [
    { earliest: -2200, latest: -2101, precision: "symbolic" },
    "symbolisch 2200–2101 v. Chr.",
  ],
  [
    { earliest: -2100, latest: -1901, precision: "century" },
    "2100–1901 v. Chr.",
  ],
  [{ earliest: 30, latest: 33, precision: "year" }, "30–33 n. Chr."],
  [{ earliest: -4, latest: 30, precision: "era" }, "4 v. Chr. – 30 n. Chr."],
  [{ earliest: 30, latest: 30, precision: "year" }, "30 n. Chr."],
])("%o → %s", (date, text) => {
  expect(formatSpan(date)).toBe(text);
});
