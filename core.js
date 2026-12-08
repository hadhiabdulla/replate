/* RePlate core logic - pure functions, no DOM, no storage.
 * Shared by the web app (index.html) and the test suite (tests.js).
 *
 * Everything here is deterministic and unit-tested. Dates are handled as
 * UTC calendar days so "days left" never depends on the clock time.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RePlateCore = factory();
  }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DAY_MS = 86400000;

  /* Parse "YYYY-MM-DD" into a UTC day number. Returns NaN on bad input. */
  function dayNumber(dateStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || "")) return NaN;
    var parts = dateStr.split("-");
    var y = +parts[0], m = +parts[1], d = +parts[2];
    if (m < 1 || m > 12 || d < 1 || d > 31) return NaN;
    return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
  }

  /* Whole calendar days from `today` to the item's expiry date.
   * Negative means expired. `today` is a "YYYY-MM-DD" string. */
  function daysLeft(item, today) {
    var t = dayNumber(today), e = dayNumber(item.expiry);
    if (isNaN(t) || isNaN(e)) return NaN;
    return e - t;
  }

  /* Status band for display and urgency sorting. */
  function statusFor(item, today) {
    var d = daysLeft(item, today);
    if (isNaN(d)) return "unknown";
    if (d < 0) return "expired";
    if (d <= 2) return "urgent";
    if (d <= 6) return "soon";
    return "fresh";
  }

  /* Use-first ordering: expired and soonest-expiring first, ties by name. */
  function sortUseFirst(items, today) {
    return items.slice().sort(function (a, b) {
      var da = daysLeft(a, today), db = daysLeft(b, today);
      if (isNaN(da) && isNaN(db)) return a.name.localeCompare(b.name);
      if (isNaN(da)) return 1;
      if (isNaN(db)) return -1;
      if (da !== db) return da - db;
      return a.name.localeCompare(b.name);
    });
  }

  /* Rule-based "cook first" ideas. Keyword match on the item name,
   * longest matching keyword wins so "soy milk" beats "milk". */
  var RECIPE_RULES = [
    ["spinach", ["dal palak (spinach dal)", "palak paneer", "spinach omelette"]],
    ["milk", ["kheer or payasam", "paneer (if close to spoiling)", "smoothie"]],
    ["yogurt", ["raita", "lassi", "marinade for chicken or paneer"]],
    ["curd", ["raita", "lassi", "marinade for chicken or paneer"]],
    ["banana", ["banana bread", "smoothie", "pancakes"]],
    ["bread", ["breadcrumbs (dry and blitz)", "croutons", "bread upma"]],
    ["tomato", ["rasam", "tomato rice", "sauce base for pasta or curry"]],
    ["potato", ["aloo fry", "mashed potato cutlets", "add to any curry"]],
    ["rice", ["fried rice with leftover vegetables", "lemon rice", "curd rice"]],
    ["chicken", ["chicken curry", "stir fry", "soup stock from bones"]],
    ["carrot", ["carrot poriyal", "soup", "grated into dosa batter"]],
    ["apple", ["stewed apples", "apple oats", "fruit salad"]],
    ["egg", ["omelette", "egg fried rice", "boiled egg salad"]],
    ["paneer", ["paneer bhurji", "paneer tikka wrap", "add to any curry"]],
    ["coriander", ["chutney", "garnish any dal", "freeze in ice cube trays"]],
    ["cucumber", ["raita", "salad", "infused water"]],
    ["onion", ["caramelized onion base", "pakoda", "freeze chopped"]],
    ["leafy", ["saute with garlic", "add to dal", "soup"]],
    ["lettuce", ["saute with garlic", "add to dal", "soup"]],
    ["fruit", ["smoothie", "fruit salad", "stewed compote"]]
  ];

  function suggestRecipes(item) {
    var name = (item.name || "").toLowerCase();
    var best = null;
    for (var i = 0; i < RECIPE_RULES.length; i++) {
      var kw = RECIPE_RULES[i][0];
      if (name.indexOf(kw) !== -1 && (!best || kw.length > best[0].length)) {
        best = RECIPE_RULES[i];
      }
    }
    if (best) return best[1];
    return ["freeze if suitable", "cook today", "share with a neighbour"];
  }

  /* Outcome statistics. `log` entries: {itemName, outcome: "used"|"thrown",
   * date}. Returns counts and the waste rate. CO2 estimate uses a fixed
   * factor (KG_CO2E_PER_ITEM) documented in the README as a rough,
   * disclosed assumption - it is an illustrative estimate, not a
   * measured saving. */
  var KG_CO2E_PER_ITEM = 0.5;

  function wasteStats(log) {
    var used = 0, thrown = 0;
    for (var i = 0; i < log.length; i++) {
      if (log[i].outcome === "used") used++;
      else if (log[i].outcome === "thrown") thrown++;
    }
    var total = used + thrown;
    return {
      used: used,
      thrown: thrown,
      total: total,
      wasteRate: total === 0 ? null : thrown / total,
      estCo2eAvoidedKg: used * KG_CO2E_PER_ITEM
    };
  }

  return {
    dayNumber: dayNumber,
    daysLeft: daysLeft,
    statusFor: statusFor,
    sortUseFirst: sortUseFirst,
    suggestRecipes: suggestRecipes,
    wasteStats: wasteStats,
    KG_CO2E_PER_ITEM: KG_CO2E_PER_ITEM
  };
}));
