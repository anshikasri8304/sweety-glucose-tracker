import { isValidDate } from './dates.js';
import { SLOTS } from './slots.js';

export const MIN_VALUE = 40;
export const MAX_VALUE = 600;

function valueError(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return 'Please enter a glucose value.';
  }
  // Accept 120 or "120", but not 120.5, "abc", true or [120].
  const isWholeNumber =
    (typeof value === 'number' && Number.isInteger(value)) ||
    (typeof value === 'string' && /^\d+$/.test(value.trim()));
  if (!isWholeNumber || Number(value) < MIN_VALUE || Number(value) > MAX_VALUE) {
    return `Value must be between ${MIN_VALUE} and ${MAX_VALUE} mg/dl.`;
  }
  return null;
}

function dateError(date, today) {
  if (!date) return 'Please choose a date.';
  if (!isValidDate(date)) return 'Please enter a valid date.';
  if (date > today) return 'Date cannot be in the future.';
  return null;
}

// Returns { data } when the input is valid, otherwise { errors } keyed by field.
export function validateReading(body, today) {
  const { date, slot, value } = body ?? {};
  const errors = {};

  const dateMessage = dateError(date, today);
  if (dateMessage) errors.date = dateMessage;
  if (!Object.hasOwn(SLOTS, slot ?? '')) errors.slot = 'Please choose a time slot.';
  const valueMessage = valueError(value);
  if (valueMessage) errors.value = valueMessage;

  if (Object.keys(errors).length > 0) return { errors };
  return { data: { date, slot, value: Number(value) } };
}
