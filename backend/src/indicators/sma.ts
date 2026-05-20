export function calculateSma(values: number[], period: number) {
  const slice = values.slice(-period);
  return slice.reduce((sum, value) => sum + value, 0) / slice.length;
}
