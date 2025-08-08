export type Sex = "male" | "female";
export type Drink = { volume: number; unit: "ml" | "oz"; abvPercent: number; quantity: number };
export type Inputs = {
  sex: Sex;
  weight: number;
  weightUnit: "kg" | "lb";
  drinks: Drink[];
  startTime: Date;
  endTime: Date;
};

export type EtgPoint = { time: Date; hoursSinceEnd: number; etgNgMl: number; pass500: boolean; pass100: boolean };

export function estimateEtGWindows(i: Inputs) {
  const weightKg = i.weightUnit === "kg" ? i.weight : i.weight * 0.45359237;

  const grams = i.drinks.reduce((sum, d) => {
    const volMl = d.unit === "ml" ? d.volume : d.volume * 29.5735;
    const ethanolMl = volMl * (d.abvPercent / 100);
    const ethanolG = ethanolMl * 0.789;
    return sum + ethanolG * d.quantity;
  }, 0);

  const stdDrinks = grams / 14;
  const r = i.sex === "male" ? 0.68 : 0.55;
  const hours = Math.max(0.5, (i.endTime.getTime() - i.startTime.getTime()) / 3.6e6);
  const bac0 = grams / (weightKg * 1000 * r);
  const elimPerHr = 0.016;
  const peakBAC = Math.max(0, bac0 - elimPerHr * (hours / 2));

  let cls: "light" | "moderate" | "heavy";
  if (stdDrinks <= 2 || peakBAC < 0.04) cls = "light";
  else if (stdDrinks <= 5 || peakBAC < 0.08) cls = "moderate";
  else cls = "heavy";

  const map = {
    light: {
      c100: [36, 48, "possible to ~36–48h"],
      c500: [24, 36, "likely to ~24h; possible ~36h"],
    },
    moderate: {
      c100: [72, 96, "likely to ~72h; possible ~96h"],
      c500: [36, 60, "likely to ~36–48h; possible ~60h"],
    },
    heavy: {
      c100: [120, 120, "possible/likely up to ~5 days"],
      c500: [48, 72, "likely to ~48h; possible ~72h"],
    },
  } as const;

  const { c100, c500 } = map[cls];
  return {
    grams,
    stdDrinks,
    peakBAC,
    classif: cls,
    windows: [
      { cutoff: 500 as const, likelyUntilHrs: c500[0], possibleUntilHrs: c500[1], notes: c500[2] },
      { cutoff: 100 as const, likelyUntilHrs: c100[0], possibleUntilHrs: c100[1], notes: c100[2] },
    ],
  };
}

/**
 * Heuristic EtG concentration model:
 *   etg(t) = E0 * exp(-t / tau)
 * Scaling:
 *   E0 = 900 * stdDrinks (ng/mL)
 *   tau (hours) = 12 (light), 18 (moderate), 24 (heavy)
 * NOTE: This is a simplified heuristic to provide a *rough* concentration trajectory
 * for planning. Real EtG results vary widely. This is NOT medical or legal advice.
 */
export function estimateEtGSeries(i: Inputs, sampleTimes: Date[]): { points: EtgPoint[]; params: { E0: number; tau: number; stdDrinks: number } } {
  const base = estimateEtGWindows(i);
  const stdDrinks = base.stdDrinks;
  const E0 = 900 * stdDrinks;
  const tau = base.classif === "light" ? 12 : base.classif === "moderate" ? 18 : 24;

  const endMs = i.endTime.getTime();
  const points: EtgPoint[] = sampleTimes.map((t) => {
    const hoursSinceEnd = (t.getTime() - endMs) / 3.6e6;
    const h = Math.max(0, hoursSinceEnd);
    const etgNgMl = h <= 0 ? 0 : E0 * Math.exp(-h / tau);
    return {
      time: t,
      hoursSinceEnd: h,
      etgNgMl,
      pass500: etgNgMl < 500,
      pass100: etgNgMl < 100,
    };
  });

  points.sort((a, b) => a.time.getTime() - b.time.getTime());

  return { points, params: { E0, tau, stdDrinks } };
}

export function estimateEtGAt(i: Inputs, when: Date) {
  return estimateEtGSeries(i, [when]).points[0];
}
