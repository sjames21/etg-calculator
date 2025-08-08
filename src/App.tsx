import React, { useMemo, useState } from "react";
import { estimateEtGWindows, estimateEtGSeries, Sex, Drink } from "./etgCalc";
import EtgChart from "./EtgChart";
import AdSlot from "./AdSlot";

export default function App() {
  const [sex, setSex] = useState<Sex>("male");
  const [weight, setWeight] = useState(70);
  const [weightUnit, setWeightUnit] = useState<"kg" | "lb">("kg");
  const [volume, setVolume] = useState(355);
  const [unit, setUnit] = useState<"ml" | "oz">("ml");
  const [abv, setAbv] = useState(5);
  const [qty, setQty] = useState(1);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [testDate, setTestDate] = useState("");
  const [testTime, setTestTime] = useState("09:00");
  const [result, setResult] = useState<any>(null);
  const [series, setSeries] = useState<any>(null);
  const [testDateTime, setTestDateTime] = useState<Date | null>(null);

  const handleCalc = () => {
    if (!startTime || !endTime) return;
    const drinks: Drink[] = [{ volume, unit, abvPercent: abv, quantity: qty }];
    const inputs = {
      sex,
      weight,
      weightUnit,
      drinks,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
    };
    const r = estimateEtGWindows(inputs);
    setResult(r);

    const tdt = testDate ? new Date(`${testDate}T${(testTime || "09:00")}:00`) : null;
    setTestDateTime(tdt);

    const end = new Date(endTime);
    const startDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

    const lastDay = (() => {
      if (testDate) {
        const td = new Date(testDate + "T00:00:00");
        return td;
      }
      const plus5 = new Date(end.getTime() + 5 * 24 * 3600 * 1000);
      return new Date(plus5.getFullYear(), plus5.getMonth(), plus5.getDate());
    })();

    const times: Date[] = [];
    let cursor = new Date(startDay);
    while (cursor.getTime() <= lastDay.getTime()) {
      const nineAM = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate(), 9, 0, 0);
      times.push(nineAM);
      cursor = new Date(cursor.getTime() + 24 * 3600 * 1000);
    }
    if (tdt) {
      const already = times.some(t => Math.abs(t.getTime() - tdt.getTime()) < 60 * 1000);
      if (!already) times.push(tdt);
    }

    const s = estimateEtGSeries(inputs, times);
    const points = s.points.map((p: any) => ({
      ...p,
      isTest: tdt ? Math.abs(new Date(p.time).getTime() - tdt.getTime()) < 60 * 1000 : false
    }));
    setSeries({ ...s, points });
  };

  const finalVerdict = useMemo(() => {
    if (!series || !testDateTime) return null;
    const pt = series.points.find((p: any) => Math.abs(new Date(p.time).getTime() - testDateTime.getTime()) < 60 * 1000);
    return pt || null;
  }, [series, testDateTime]);

  return (
    <div className="p-6 max-w-3xl mx-auto font-sans">
      <h1 className="text-2xl font-bold mb-4">ETG Detection Window Calculator</h1>

      {/* Top Ad */}
      <div className="mb-4">
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1684224416438879"
            crossorigin="anonymous"></script>
      </div>

      <div className="grid md:grid-cols-2 gap-3 mb-4">
        <label className="flex items-center gap-2">
          <span className="w-28">Sex</span>
          <select value={sex} onChange={(e) => setSex(e.target.value as Sex)} className="border p-1 flex-1">
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Weight</span>
          <input type="number" value={weight} onChange={(e) => setWeight(+e.target.value)} className="border p-1 w-28" />
          <select value={weightUnit} onChange={(e) => setWeightUnit(e.target.value as any)} className="border p-1">
            <option value="kg">kg</option>
            <option value="lb">lb</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Drink vol</span>
          <input type="number" value={volume} onChange={(e) => setVolume(+e.target.value)} className="border p-1 w-28" />
          <select value={unit} onChange={(e) => setUnit(e.target.value as any)} className="border p-1">
            <option value="ml">mL</option>
            <option value="oz">oz</option>
          </select>
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">ABV %</span>
          <input type="number" value={abv} onChange={(e) => setAbv(+e.target.value)} className="border p-1 w-28" />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Quantity</span>
          <input type="number" value={qty} onChange={(e) => setQty(+e.target.value)} className="border p-1 w-28" />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Start</span>
          <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="border p-1 flex-1" />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">End</span>
          <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="border p-1 flex-1" />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Test date</span>
          <input type="date" value={testDate} onChange={(e) => setTestDate(e.target.value)} className="border p-1 flex-1" />
        </label>
        <label className="flex items-center gap-2">
          <span className="w-28">Test time</span>
          <input type="time" value={testTime} onChange={(e) => setTestTime(e.target.value)} className="border p-1 flex-1" />
        </label>
      </div>

      <button onClick={handleCalc} className="bg-blue-500 text-white px-4 py-2 rounded">Calculate</button>

      {result && (
        <div className="mt-6 border p-4 rounded bg-gray-50">
          <h2 className="text-lg font-bold mb-2">Episode Summary</h2>
          <p>Total grams ethanol: {result.grams.toFixed(1)} g</p>
          <p>Standard drinks: {result.stdDrinks.toFixed(1)}</p>
          <p>Peak BAC (est): {(result.peakBAC * 100).toFixed(2)}%</p>
          <p>Episode class: {result.classif}</p>
          <ul className="mt-2 list-disc pl-5">
            {result.windows.map((w: any) => (
              <li key={w.cutoff}>
                <strong>{w.cutoff} ng/mL:</strong> likely until {w.likelyUntilHrs}h; possible until {w.possibleUntilHrs}h — {w.notes}
              </li>
            ))}
          </ul>
        </div>
      )}

      {series && (
        <div className="mt-6 border p-4 rounded bg-gray-50">
          <h2 className="text-lg font-bold mb-2">EtG Curve & Per‑Day Estimate</h2>
          <div className="mb-4">
            <EtgChart
              width={800}
              height={320}
              data={series.points.map((p: any) => ({
                time: new Date(p.time),
                hoursSinceEnd: p.hoursSinceEnd,
                etgNgMl: p.etgNgMl,
                isTest: p.isTest
              }))}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border">
              <thead>
                <tr className="bg-white">
                  <th className="border p-2 text-left">Date/Time</th>
                  <th className="border p-2 text-right">Hours since end</th>
                  <th className="border p-2 text-right">Est. EtG (ng/mL)</th>
                  <th className="border p-2 text-center">Pass @ 500</th>
                  <th className="border p-2 text-center">Pass @ 100</th>
                </tr>
              </thead>
              <tbody>
                {series.points.map((p: any, idx: number) => (
                  <tr key={idx} className={`${p.isTest ? "bg-yellow-100" : idx % 2 ? "bg-gray-100" : "bg-white"}`}>
                    <td className="border p-2">{new Date(p.time).toLocaleString()}</td>
                    <td className="border p-2 text-right">{p.hoursSinceEnd.toFixed(1)}</td>
                    <td className="border p-2 text-right">{p.etgNgMl.toFixed(0)}</td>
                    <td className="border p-2 text-center">{p.pass500 ? "✅" : "❌"}</td>
                    <td className="border p-2 text-center">{p.pass100 ? "✅" : "❌"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bottom Ad */}
      <div className="mt-6">
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1684224416438879"
            crossorigin="anonymous"></script>
      </div>

      <p className="text-xs mt-4 text-gray-500">
        Notes: The curve uses a simple exponential decay heuristic to visualize EtG vs time and assess pass/fail vs 100 and 500 ng/mL.
        Real-world ETG varies with hydration, metabolism, and lab methods. Not medical or legal advice.
      </p>
    </div>
  );
}
