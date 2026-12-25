
// Emergency Fund Planner — pure domain logic. Sample data only, not financial advice.
// Money is handled in integer cents internally to avoid floating-point drift.
const toCents = (dollars) => Math.round(Number(dollars) * 100);
const toDollars = (cents) => Math.round(cents) / 100;

const DEFAULT_PROFILE = {
  monthlyEssentialExpenses: 3200, monthlyIncome: 6500, currentSavings: 7500,
  monthlyContribution: 400, targetMonths: 6, dependents: 1,
  incomeType: "single", sampleApyPercent: 4.0,
};
const INCOME_TYPES = ["dual-stable", "single", "variable"];

function validateProfile(p) {
  const errors = {};
  if (!p || typeof p !== "object") return { profile: "Profile is required" };
  const num = (k, min, max) => {
    const v = Number(p[k]);
    if (p[k] === undefined || p[k] === "" || Number.isNaN(v)) errors[k] = `${k} must be a number`;
    else if (v < min || v > max) errors[k] = `${k} must be between ${min} and ${max}`;
  };
  num("monthlyEssentialExpenses", 1, 100000);
  num("monthlyIncome", 0, 200000);
  num("currentSavings", 0, 5000000);
  num("monthlyContribution", 0, 50000);
  num("targetMonths", 1, 24);
  num("dependents", 0, 10);
  num("sampleApyPercent", 0, 20);
  if (!INCOME_TYPES.includes(p.incomeType)) errors.incomeType = `incomeType must be one of ${INCOME_TYPES.join(", ")}`;
  return errors;
}

// Transparent, explainable recommendation: every added month has a stated reason.
function recommendedMonths(p) {
  const reasons = [{ label: "Base reserve for most households", months: 3 }];
  if (p.incomeType === "single") reasons.push({ label: "Single income — no second paycheck to fall back on", months: 2 });
  if (p.incomeType === "variable") reasons.push({ label: "Variable / freelance income", months: 3 });
  if (Number(p.dependents) >= 1) reasons.push({ label: "At least one dependent", months: 1 });
  if (Number(p.dependents) >= 3) reasons.push({ label: "Three or more dependents", months: 1 });
  const months = Math.min(12, reasons.reduce((s, r) => s + r.months, 0));
  return { months, reasons };
}

function statusFor(monthsCovered, recommended) {
  if (monthsCovered < 1) return { band: "critical", label: "Critical — under 1 month covered" };
  if (monthsCovered < 3) return { band: "starter", label: "Starter fund — building toward 3 months" };
  if (monthsCovered < recommended) return { band: "building", label: "Building — past 3 months, below your recommended target" };
  return { band: "funded", label: "Funded — at or above your recommended target" };
}

// Monthly compounding: contribution at month end, APY converted to a monthly rate.
function projectSavings(currentDollars, monthlyDollars, apyPercent, months) {
  const r = Number(apyPercent) / 100 / 12;
  let balance = toCents(currentDollars);
  const contribution = toCents(monthlyDollars);
  for (let m = 0; m < months; m++) balance = Math.round(balance * (1 + r)) + contribution;
  return toDollars(balance);
}

function monthsToGoal(gapCents, monthlyCents) {
  if (gapCents <= 0) return 0;
  if (monthlyCents <= 0) return null; // unreachable at $0/month — stated honestly, never faked
  return Math.ceil(gapCents / monthlyCents);
}

function analyze(p) {
  const essential = toCents(p.monthlyEssentialExpenses);
  const savings = toCents(p.currentSavings);
  const contribution = toCents(p.monthlyContribution);
  const rec = recommendedMonths(p);
  const targetMonths = Number(p.targetMonths);
  const target = essential * targetMonths;
  const recommendedTarget = essential * rec.months;
  const gap = Math.max(0, target - savings);
  const monthsCovered = essential ? savings / essential : 0;
  const surplus = Math.max(0, savings - target);
  return {
    recommended: { months: rec.months, reasons: rec.reasons, targetAmount: toDollars(recommendedTarget) },
    targetMonths,
    targetAmount: toDollars(target),
    currentSavings: toDollars(savings),
    gap: toDollars(gap),
    surplusAboveTarget: toDollars(surplus),
    monthsCovered: Math.round(monthsCovered * 100) / 100,
    progressPercent: target ? Math.min(100, Math.round((savings / target) * 1000) / 10) : 100,
    status: statusFor(monthsCovered, rec.months),
    monthsToGoal: monthsToGoal(gap, contribution),
    // What the monthly contribution means against income (null when income is 0).
    savingsRatePercent: Number(p.monthlyIncome) > 0
      ? Math.round((Number(p.monthlyContribution) / Number(p.monthlyIncome)) * 1000) / 10 : null,
    projections: [12, 24, 36].map((months) => ({
      months,
      balance: projectSavings(p.currentSavings, p.monthlyContribution, p.sampleApyPercent, months),
    })),
    // Educational tiering only: first month instantly available, the rest in savings.
    tiers: [
      { name: "Tier 1 — immediate access (checking/cash)", amount: toDollars(Math.min(savings, essential)) },
      { name: "Tier 2 — high-yield savings (sample)", amount: toDollars(Math.max(0, savings - essential)) },
    ],
    milestones: [1, 3, rec.months].filter((v, i, a) => a.indexOf(v) === i).map((m) => ({
      months: m, amount: toDollars(essential * m), reached: savings >= essential * m,
      monthsAway: monthsToGoal(Math.max(0, essential * m - savings), contribution),
    })),
  };
}

// Stress tests: what breaks, and by how much — shortfall is never hidden.
function stressTests(p) {
  const essential = Number(p.monthlyEssentialExpenses);
  const savings = Number(p.currentSavings);
  const incomeLoss = [3, 6, 9].map((months) => {
    const need = essential * months;
    return { scenario: `No income for ${months} months`, need,
      covered: savings >= need, shortfall: Math.max(0, need - savings),
      remainingAfter: Math.max(0, savings - need) };
  });
  const shocks = [1000, 2500, 5000].map((shock) => ({
    scenario: `One-time $${shock.toLocaleString()} expense shock`, need: shock,
    covered: savings >= shock, shortfall: Math.max(0, shock - savings),
    monthsCoveredAfter: essential ? Math.round((Math.max(0, savings - shock) / essential) * 100) / 100 : 0,
  }));
  return [...incomeLoss, ...shocks];
}

function contributionScenarios(p) {
  const essential = toCents(p.monthlyEssentialExpenses);
  const gap = Math.max(0, essential * Number(p.targetMonths) - toCents(p.currentSavings));
  const amounts = [...new Set([100, 250, 400, 750, Number(p.monthlyContribution)].filter((a) => a > 0))].sort((a, b) => a - b);
  return amounts.map((amount) => ({
    monthlyContribution: amount,
    monthsToGoal: monthsToGoal(gap, toCents(amount)),
    isCurrent: amount === Number(p.monthlyContribution),
  }));
}

function createStore() {
  let scenarios = [
    { id: "sample-1", name: "Sample: single income, 1 dependent", profile: { ...DEFAULT_PROFILE } },
    { id: "sample-2", name: "Sample: dual income, starter fund", profile: { monthlyEssentialExpenses: 4100, monthlyIncome: 9800, currentSavings: 3000, monthlyContribution: 600, targetMonths: 3, dependents: 0, incomeType: "dual-stable", sampleApyPercent: 4.0 } },
  ];
  let nextId = 3;
  return {
    listScenarios: () => scenarios.map((s) => ({ ...s, analysis: analyze(s.profile) })),
    addScenario(input) {
      if (!input || !input.name || !String(input.name).trim()) return { errors: { name: "Scenario name is required" } };
      const errors = validateProfile(input.profile);
      if (Object.keys(errors).length) return { errors };
      const scenario = { id: `scenario-${nextId++}`, name: String(input.name).trim(), profile: input.profile };
      scenarios.push(scenario);
      return { scenario: { ...scenario, analysis: analyze(scenario.profile) } };
    },
    deleteScenario(id) {
      const before = scenarios.length;
      scenarios = scenarios.filter((s) => s.id !== id);
      return scenarios.length < before;
    },
  };
}

module.exports = { DEFAULT_PROFILE, INCOME_TYPES, validateProfile, recommendedMonths, statusFor,
  projectSavings, monthsToGoal, analyze, stressTests, contributionScenarios, createStore };
