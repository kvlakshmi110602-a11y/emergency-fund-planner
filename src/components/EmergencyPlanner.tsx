
import React, { useEffect, useState } from "react";
import type { Analysis, EmergencyProfile } from "../types";

const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

// Accessible planner: labelled inputs, aria-live results, progressbar with text value.
export function EmergencyPlanner({ initial }: { initial: EmergencyProfile }) {
  const [profile, setProfile] = useState(initial);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) })
      .then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(Object.values(d.errors || {}).join(". ")); return d; })
      .then((d) => { setAnalysis(d.analysis); setError(""); })
      .catch((e) => setError(e.message));
  }, [profile]);

  const field = (label: string, key: keyof EmergencyProfile) => (
    <label>{label}
      <input type="number" value={profile[key] as number}
        onChange={(e) => setProfile({ ...profile, [key]: Number(e.target.value) })} />
    </label>
  );

  return (
    <main>
      <h1>Emergency Fund Planner</h1>
      <p>Sample data only — an educational planning demo, not financial advice.</p>
      <form aria-label="Emergency fund inputs">
        {field("Monthly essential expenses ($)", "monthlyEssentialExpenses")}
        {field("Current savings ($)", "currentSavings")}
        {field("Monthly contribution ($)", "monthlyContribution")}
        {field("Target months", "targetMonths")}
        {field("Dependents", "dependents")}
        <label>Income type
          <select value={profile.incomeType} onChange={(e) => setProfile({ ...profile, incomeType: e.target.value as EmergencyProfile["incomeType"] })}>
            <option value="dual-stable">Dual stable income</option>
            <option value="single">Single income</option>
            <option value="variable">Variable income</option>
          </select>
        </label>
      </form>
      {error && <p role="alert">{error}</p>}
      {analysis && (
        <section aria-live="polite">
          <h2>{analysis.status.label}</h2>
          <p>Recommended: {analysis.recommended.months} months ({money(analysis.recommended.targetAmount)})</p>
          <ul>{analysis.recommended.reasons.map((r) => <li key={r.label}>{r.label}: +{r.months} month(s)</li>)}</ul>
          <div role="progressbar" aria-valuenow={analysis.progressPercent} aria-valuemin={0} aria-valuemax={100}
               aria-label={`Progress to target: ${analysis.progressPercent}%`} />
          <p>{analysis.monthsCovered} months covered · gap {money(analysis.gap)} ·
             {analysis.monthsToGoal === null ? " unreachable at $0/month" : ` ${analysis.monthsToGoal} month(s) to goal`}</p>
        </section>
      )}
    </main>
  );
}
