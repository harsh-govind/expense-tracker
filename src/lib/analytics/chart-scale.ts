export function getChartMax(values: number[]) {
  const max = Math.max(0, ...values);

  if (!max) {
    return 100;
  }

  const step = 10 ** Math.floor(Math.log10(max));
  const nice = [1, 2, 4, 5, 8, 10].find((factor) => factor * step >= max) ?? 10;
  return nice * step;
}
