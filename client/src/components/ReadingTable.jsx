import { formatDate, SLOTS } from '../format.js';

// Edit and Delete buttons appear only when handlers are passed in.
export default function ReadingTable({ readings, onEdit, onDelete }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>mg/dl</th>
            {onEdit && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {readings.map((reading) => (
            <tr key={reading.id}>
              <td>{formatDate(reading.date)}</td>
              <td>{SLOTS[reading.slot]}</td>
              <td>{reading.value}</td>
              {onEdit && (
                <td className="buttons">
                  <button type="button" className="secondary" onClick={() => onEdit(reading)}>Edit</button>
                  <button type="button" className="danger" onClick={() => onDelete(reading)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
