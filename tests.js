/* RePlate test suite. Run: node tests.js
 * Covers day math, status bands, use-first sorting, recipe rules and
 * waste statistics. Exits non-zero on the first failure count > 0. */
"use strict";

const assert = require("assert");
const core = require("./core.js");

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    fn();
    passed++;
    console.log("PASS  " + name);
  } catch (err) {
    failed++;
    console.log("FAIL  " + name + "  ->  " + err.message);
  }
}

const TODAY = "2026-12-08";
const item = (name, expiry) => ({ name, expiry });

// --- dayNumber ------------------------------------------------------------
test("dayNumber parses a valid date", () => {
  assert.strictEqual(core.dayNumber("2026-12-08"),
    Math.floor(Date.UTC(2026, 11, 8) / 86400000));
});
test("dayNumber rejects bad input", () => {
  assert.ok(isNaN(core.dayNumber("08/12/2026")));
  assert.ok(isNaN(core.dayNumber("2026-13-01")));
  assert.ok(isNaN(core.dayNumber("")));
  assert.ok(isNaN(core.dayNumber(undefined)));
});

// --- daysLeft --------------------------------------------------------------
test("daysLeft: same day is 0, future positive, past negative", () => {
  assert.strictEqual(core.daysLeft(item("milk", "2026-12-08"), TODAY), 0);
  assert.strictEqual(core.daysLeft(item("milk", "2026-12-11"), TODAY), 3);
  assert.strictEqual(core.daysLeft(item("milk", "2026-12-05"), TODAY), -3);
});
test("daysLeft crosses month and year boundaries", () => {
  assert.strictEqual(core.daysLeft(item("milk", "2027-01-02"), "2026-12-30"), 3);
});

// --- statusFor -------------------------------------------------------------
test("statusFor bands: expired / urgent / soon / fresh", () => {
  assert.strictEqual(core.statusFor(item("a", "2026-12-07"), TODAY), "expired");
  assert.strictEqual(core.statusFor(item("a", "2026-12-08"), TODAY), "urgent");
  assert.strictEqual(core.statusFor(item("a", "2026-12-10"), TODAY), "urgent");
  assert.strictEqual(core.statusFor(item("a", "2026-12-13"), TODAY), "soon");
  assert.strictEqual(core.statusFor(item("a", "2026-12-20"), TODAY), "fresh");
});

// --- sortUseFirst ----------------------------------------------------------
test("sortUseFirst puts expired and soonest first", () => {
  const items = [
    item("rice", "2026-12-30"),
    item("spinach", "2026-12-09"),
    item("yogurt", "2026-12-06"), // expired
    item("eggs", "2026-12-14")
  ];
  const sorted = core.sortUseFirst(items, TODAY).map(i => i.name);
  assert.deepStrictEqual(sorted, ["yogurt", "spinach", "eggs", "rice"]);
});
test("sortUseFirst does not mutate the input array", () => {
  const items = [item("b", "2026-12-20"), item("a", "2026-12-09")];
  core.sortUseFirst(items, TODAY);
  assert.strictEqual(items[0].name, "b");
});
test("sortUseFirst pushes unparseable dates to the end", () => {
  const items = [item("mystery", "not-a-date"), item("milk", "2026-12-12")];
  assert.strictEqual(core.sortUseFirst(items, TODAY)[0].name, "milk");
});

// --- suggestRecipes --------------------------------------------------------
test("suggestRecipes keyword match", () => {
  assert.ok(core.suggestRecipes(item("spinach", "2026-12-09"))
    .some(r => r.indexOf("palak") !== -1));
});
test("suggestRecipes longest keyword wins (soy milk -> milk rule)", () => {
  const r = core.suggestRecipes(item("soy milk", "2026-12-10"));
  assert.ok(r.some(x => x.indexOf("smoothie") !== -1));
});
test("suggestRecipes falls back to generic advice", () => {
  const r = core.suggestRecipes(item("quinoa", "2026-12-10"));
  assert.deepStrictEqual(r,
    ["freeze if suitable", "cook today", "share with a neighbour"]);
});

// --- wasteStats ------------------------------------------------------------
test("wasteStats counts outcomes and computes the waste rate", () => {
  const log = [
    { itemName: "milk", outcome: "used", date: TODAY },
    { itemName: "bread", outcome: "used", date: TODAY },
    { itemName: "spinach", outcome: "thrown", date: TODAY }
  ];
  const s = core.wasteStats(log);
  assert.strictEqual(s.used, 2);
  assert.strictEqual(s.thrown, 1);
  assert.strictEqual(s.total, 3);
  assert.ok(Math.abs(s.wasteRate - 1 / 3) < 1e-9);
  assert.ok(Math.abs(s.estCo2eAvoidedKg - 1.0) < 1e-9);
});
test("wasteStats on an empty log has a null waste rate", () => {
  const s = core.wasteStats([]);
  assert.strictEqual(s.total, 0);
  assert.strictEqual(s.wasteRate, null);
  assert.strictEqual(s.estCo2eAvoidedKg, 0);
});
test("wasteStats ignores unknown outcomes", () => {
  const s = core.wasteStats([{ itemName: "x", outcome: "ate?", date: TODAY }]);
  assert.strictEqual(s.total, 0);
});

console.log("\n" + passed + " passed, " + failed + " failed");
process.exit(failed === 0 ? 0 : 1);
