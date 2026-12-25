
export type IncomeType = "dual-stable" | "single" | "variable";
export interface EmergencyProfile {
  monthlyEssentialExpenses: number; monthlyIncome: number; currentSavings: number;
  monthlyContribution: number; targetMonths: number; dependents: number;
  incomeType: IncomeType; sampleApyPercent: number;
}
export interface Analysis {
  recommended: { months: number; targetAmount: number; reasons: { label: string; months: number }[] };
  targetAmount: number; gap: number; monthsCovered: number; progressPercent: number;
  status: { band: string; label: string }; monthsToGoal: number | null;
}
