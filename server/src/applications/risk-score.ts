/**
 * Heuristic risk score (0..100). Ported from the existing frontend
 * `app/lib/db.ts`. Phase 2 will add an AI-augmented score on top of this.
 */
export function computeRiskScore(input: {
  age?: number;
  smoker?: boolean;
  preExisting?: string;
  height?: string;
  weight?: string;
}): number {
  const age = Number(input.age ?? 30);
  let score = 10;
  score += Math.max(0, age - 25) * 0.9;
  if (input.smoker) score += 25;
  if (input.preExisting && input.preExisting.trim() !== '' && input.preExisting !== 'none') {
    score += 18;
  }
  // BMI from "165 cm" and "62 kg"
  const heightCm = parseFloat(String(input.height ?? '').replace(/[^0-9.]/g, ''));
  const weightKg = parseFloat(String(input.weight ?? '').replace(/[^0-9.]/g, ''));
  if (heightCm > 0 && weightKg > 0) {
    const m = heightCm / 100;
    const bmi = weightKg / (m * m);
    if (bmi >= 30) score += 12;
    else if (bmi >= 27) score += 7;
    else if (bmi < 17) score += 6;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}
