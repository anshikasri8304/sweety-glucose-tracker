export function summarise(values) {
  if (values.length === 0) {
    return { count: 0, highest: null, lowest: null, average: null };
  }
  const total = values.reduce((sum, value) => sum + value, 0);
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((total * 10) / values.length) / 10,
  };
}
