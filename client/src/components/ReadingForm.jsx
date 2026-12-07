import { useState } from 'react';
import { SLOTS, todayString } from '../format.js';

// The same rules and messages as the server, for instant feedback. The server
// still checks everything, including the per-day rules.
function validate({ date, value }) {
  const errors = {};
  if (!date) errors.date = 'Please choose a date.';
  else if (date > todayString()) errors.date = 'Date cannot be in the future.';

  const text = value.trim();
  if (!text) errors.value = 'Please enter a glucose value.';
  else if (!/^\d+$/.test(text) || Number(text) < 40 || Number(text) > 600) {
    errors.value = 'Value must be between 40 and 600 mg/dl.';
  }
  return errors;
}

export default function ReadingForm({ reading, onSave, onCancel }) {
  const empty = { date: todayString(), slot: 'fasting', value: '' };
  const [form, setForm] = useState(
    reading ? { date: reading.date, slot: reading.slot, value: String(reading.value) } : empty,
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  function change(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setErrors({});
    setFormError('');
    setSaved(false);
  }

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    setFormError('');
    setSaved(false);
    if (Object.keys(found).length > 0) return;

    setBusy(true);
    try {
      await onSave({ ...form, value: Number(form.value.trim()) });
      if (!reading) {
        setForm({ ...form, value: '' });
        setSaved(true);
      }
    } catch (err) {
      if (err.fields) setErrors(err.fields);
      else setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name) =>
    errors[name] && <span className="error" role="alert">{errors[name]}</span>;

  return (
    <form className="card" onSubmit={submit} noValidate>
      <h2>{reading ? 'Edit reading' : 'Add a reading'}</h2>
      {formError && <p className="error" role="alert">{formError}</p>}
      {saved && <p className="success" role="status">Reading saved.</p>}
      <div className="row">
        <label>
          Date
          <input type="date" name="date" value={form.date} max={todayString()} onChange={change} aria-invalid={!!errors.date} />
          {fieldError('date')}
        </label>
        <label>
          Time slot
          <select name="slot" value={form.slot} onChange={change} aria-invalid={!!errors.slot}>
            {Object.entries(SLOTS).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
          {fieldError('slot')}
        </label>
        <label>
          Glucose (mg/dl)
          <input name="value" inputMode="numeric" value={form.value} onChange={change} aria-invalid={!!errors.value} />
          {fieldError('value')}
        </label>
      </div>
      <div className="actions">
        <button type="submit" disabled={busy}>{reading ? 'Save changes' : 'Add reading'}</button>
        {reading && (
          <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
