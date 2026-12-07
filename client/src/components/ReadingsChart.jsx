import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatDate, SLOTS } from '../format.js';

const SLOT_ORDER = Object.keys(SLOTS);

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const reading = payload[0].payload;
  return (
    <div className="card">
      <strong>{reading.value} mg/dl</strong>
      <div className="muted">{formatDate(reading.date)}, {SLOTS[reading.slot]}</div>
    </div>
  );
}

export default function ReadingsChart({ readings }) {
  // A numeric x position keeps the days evenly spaced even when readings are missed.
  const points = readings.map((reading) => ({
    ...reading,
    position: Number(reading.date.slice(8)) + SLOT_ORDER.indexOf(reading.slot) / SLOT_ORDER.length,
  }));
  // Reports start on the 1st. Label every few days, up to the last day with data.
  const lastDay = Math.floor(points.at(-1).position);
  const step = Math.ceil(lastDay / 10);
  const days = Array.from({ length: Math.ceil(lastDay / step) }, (_, i) => 1 + i * step);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={points} margin={{ top: 8, right: 12, bottom: 16, left: 0 }}>
        <CartesianGrid stroke="#e6e8ec" vertical={false} />
        <XAxis
          dataKey="position"
          type="number"
          domain={[1, lastDay + 0.75]}
          ticks={days}
          tickLine={false}
          label={{ value: 'Day of month', position: 'insideBottom', offset: -10 }}
        />
        <YAxis width={40} tickLine={false} axisLine={false} domain={['auto', 'auto']} />
        <Tooltip content={<ChartTooltip />} />
        <Line dataKey="value" stroke="#2a78d6" strokeWidth={2} dot={{ r: 2 }} activeDot={{ r: 5 }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
