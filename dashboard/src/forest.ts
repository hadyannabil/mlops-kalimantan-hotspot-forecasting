export type Forest = (number | [number, number, number, number])[][];
export interface Region {
  name: string;
  province: string;
  counts: number[];
  std: number[];
  actual: number[];
}
export type Data = {
  regions: Region[];
  dates: string[];
  forest: Forest;
  areas: [string, number, number][];
  coast: string;
};
export const sum = (a: number[]) => a.reduce((v, x) => v + x, 0);
export function features(history: number[], iso: string) {
  if (
    history.length !== 8 ||
    history.some((x) => !Number.isInteger(x) || x < 0)
  )
    throw Error("Riwayat harus berisi 8 cacahan harian.");
  const t = history[7],
    recent = history.slice(1),
    mean = sum(recent) / 7;
  const date = new Date(iso + "T00:00:00Z");
  return [
    t,
    t - history[6],
    history[6],
    history[5],
    history[4],
    history[0],
    sum(history.slice(5)) / 3,
    mean,
    Math.max(...recent),
    Math.sqrt(sum(recent.map((x) => (x - mean) ** 2)) / 6),
    date.getUTCMonth() + 1,
    1 + (date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86400000,
  ];
}
// Region positions follow the fitted OneHotEncoder, not alphabetical display order.
export function score(
  forest: Forest,
  region: number,
  history: number[],
  iso: string,
  savedStd?: number,
) {
  const x = features(history, iso).map(Math.fround);
  // Preserve pandas rolling std roundoff in the archived model inputs.
  if (savedStd !== undefined) x[9] = Math.fround(savedStd);
  let total = 0;
  for (const tree of forest) {
    let node = tree[0];
    while (typeof node !== "number") {
      const [f, threshold, left, right] = node;
      const value = f < 56 ? +(region === f) : x[f - 56];
      node = tree[value <= threshold ? left : right];
    }
    total += node;
  }
  return total / forest.length;
}
