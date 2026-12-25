import React from "react";
import { EmergencyPlanner } from "./components/EmergencyPlanner";

export default function App() {
  return <EmergencyPlanner initial={{ monthlyEssentialExpenses: 3200, monthlyIncome: 6500, currentSavings: 7500, monthlyContribution: 400, targetMonths: 6, dependents: 1, incomeType: "single", sampleApyPercent: 4 }} />;
}
