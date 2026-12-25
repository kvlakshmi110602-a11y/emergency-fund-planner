
const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_PROFILE, validateProfile, recommendedMonths, analyze, stressTests,
  contributionScenarios, projectSavings, monthsToGoal, createStore } = require("../lib/emergency");

test("default profile is valid", () => assert.deepEqual(validateProfile(DEFAULT_PROFILE), {}));
test("validation rejects bad income type and negative savings", () => {
  const e = validateProfile({ ...DEFAULT_PROFILE, incomeType: "lottery", currentSavings: -5 });
  assert.ok(e.incomeType && e.currentSavings);
});
test("recommended months: single income + 1 dependent = 6 with reasons", () => {
  const r = recommendedMonths(DEFAULT_PROFILE);
  assert.equal(r.months, 6);
  assert.equal(r.reasons.reduce((s, x) => s + x.months, 0), 6);
});
test("recommended months: dual-stable, no dependents = 3; variable + 3 dependents caps at 12 logic", () => {
  assert.equal(recommendedMonths({ incomeType: "dual-stable", dependents: 0 }).months, 3);
  assert.equal(recommendedMonths({ incomeType: "variable", dependents: 3 }).months, 8);
});
test("analyze target, gap, coverage and progress", () => {
  const a = analyze(DEFAULT_PROFILE); // 3200 x 6 = 19200 target, 7500 saved
  assert.equal(a.targetAmount, 19200);
  assert.equal(a.gap, 11700);
  assert.equal(a.monthsCovered, 2.34);
  assert.equal(a.progressPercent, 39.1);
  assert.equal(a.status.band, "starter");
});
test("months to goal rounds up and $0 contribution is honestly unreachable", () => {
  assert.equal(monthsToGoal(1170000, 40000), 30); // ceil(11700/400)
  assert.equal(monthsToGoal(1170000, 0), null);
  assert.equal(monthsToGoal(0, 0), 0);
});
test("funded profile reports surplus and 100% progress", () => {
  const a = analyze({ ...DEFAULT_PROFILE, currentSavings: 25000 });
  assert.equal(a.gap, 0); assert.equal(a.surplusAboveTarget, 5800);
  assert.equal(a.progressPercent, 100); assert.equal(a.status.band, "funded");
});
test("critical band under one month", () => {
  assert.equal(analyze({ ...DEFAULT_PROFILE, currentSavings: 1000 }).status.band, "critical");
});
test("projection compounds monthly and adds contributions", () => {
  assert.equal(projectSavings(0, 100, 0, 12), 1200);
  assert.ok(projectSavings(10000, 0, 12, 12) > 11200); // ~1%/mo compounding
  const a = analyze(DEFAULT_PROFILE);
  assert.ok(a.projections[2].balance > a.projections[0].balance);
});
test("tiers split first month vs the rest and sum to savings", () => {
  const a = analyze(DEFAULT_PROFILE);
  assert.equal(a.tiers[0].amount, 3200);
  assert.equal(a.tiers[0].amount + a.tiers[1].amount, 7500);
});
test("milestones mark reached and months away", () => {
  const a = analyze(DEFAULT_PROFILE);
  const one = a.milestones.find((m) => m.months === 1);
  const six = a.milestones.find((m) => m.months === 6);
  assert.equal(one.reached, true); assert.equal(six.reached, false); assert.equal(six.monthsAway, 30);
});
test("stress tests expose shortfalls", () => {
  const s = stressTests(DEFAULT_PROFILE);
  const six = s.find((x) => x.scenario.includes("6 months"));
  assert.equal(six.need, 19200); assert.equal(six.covered, false); assert.equal(six.shortfall, 11700);
  const shock = s.find((x) => x.need === 1000);
  assert.equal(shock.covered, true); assert.equal(shock.monthsCoveredAfter, 2.03);
});
test("contribution scenarios are sorted, include current, faster saves sooner", () => {
  const c = contributionScenarios(DEFAULT_PROFILE);
  assert.ok(c.some((x) => x.isCurrent && x.monthlyContribution === 400));
  assert.ok(c[0].monthsToGoal > c[c.length - 1].monthsToGoal);
});
test("store adds, lists with analysis, deletes, and rejects invalid scenarios", () => {
  const store = createStore();
  assert.equal(store.listScenarios().length, 2);
  const bad = store.addScenario({ name: "", profile: DEFAULT_PROFILE });
  assert.ok(bad.errors.name);
  const ok = store.addScenario({ name: "My plan", profile: DEFAULT_PROFILE });
  assert.equal(ok.scenario.analysis.targetAmount, 19200);
  assert.equal(store.deleteScenario(ok.scenario.id), true);
  assert.equal(store.deleteScenario("nope"), false);
});
